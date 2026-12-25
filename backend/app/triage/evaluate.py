"""How often each way of judging a call is wrong. Run with: python -m app.triage.evaluate

    --save     replace the published results
    --check    fail if they no longer match the code (without the language model)

The language model takes part when LLM_URL and LLM_MODEL are set. That sends invented calls to the
service and may cost money. It is asked only about the calls that nothing was tuned on.

Free services allow few requests. So this asks slowly (LLM_PER_MINUTE, 4 unless set), remembers
each answer in a file that Git ignores, and stops when the day's limit is reached. Run it again the
next day and it goes on from there. Results can be saved once every call has an answer.

LLM_LABEL describes the model in the published results. LLM_PRICE_IN and LLM_PRICE_OUT, in dollars
per million tokens, give the cost.
"""

import asyncio
import hashlib
import json
import os
import statistics
import sys
import time
from collections import Counter
from dataclasses import dataclass, replace
from pathlib import Path

from pydantic import BaseModel, PostgresDsn, RedisDsn, SecretStr

from app.core.config import Settings
from app.incidents.domain import Answer, Kind, Severity, triage
from app.triage.domain import Opinion, Sign, raised
from app.triage.model import INSTRUCTIONS, LanguageModel
from app.triage.words import second_opinion

HERE = Path(__file__).parent
PUBLISHED = HERE / "results.json"
ANSWERS = {"y": Answer.YES, "n": Answer.NO, "?": Answer.NOT_SURE}
ANSWERS_FILE = Path(".triage-answers.txt")
GIVE_UP_AFTER = 3


@dataclass(frozen=True)
class Case:
    part: str
    language: str
    right: Severity
    by_answers: Severity
    kind: Kind
    text: str


class Score(BaseModel):
    """Serious means P1 or P2. A missed case was judged less serious than it is."""

    serious: int
    missed: int
    missed_p1: int
    minor: int
    false_alarms: int


class ModelRun(BaseModel):
    model: str
    calls: int
    unusable: int
    seconds_median: float
    seconds_p95: float
    tokens_in: int
    tokens_out: int
    dollars_per_1000_calls: float | None


class Results(BaseModel):
    scores: dict[str, dict[str, Score]]  # part, then method
    by_language: dict[str, dict[str, Score]]  # held-out calls only
    model_run: ModelRun | None


def cases() -> list[Case]:
    found = []
    for name, parts in (("cases", ("development", "held_out")), ("cases_indirect", ("indirect",))):
        seen: Counter[tuple[str, str]] = Counter()
        for line in (HERE / f"{name}.txt").read_text(encoding="utf-8").splitlines():
            if not line or line.startswith("#"):
                continue
            language, right, pressed, kind, text = line.split("|")
            awake, breathing, bleeding = (ANSWERS[letter] for letter in pressed)
            # The Hindi calls translate the English ones in the same order. Splitting by place
            # keeps a call and its translations on the same side.
            part = parts[seen[language, right] % len(parts)]
            seen[language, right] += 1
            by_answers = triage(awake, breathing, bleeding, Kind(kind))
            found.append(Case(part, language, Severity(int(right)), by_answers, Kind(kind), text))
    return found


def score(judged: list[tuple[Case, Severity]]) -> Score:
    serious = [(case, level) for case, level in judged if case.right <= Severity.P2]
    minor = [level for case, level in judged if case.right > Severity.P2]
    return Score(
        serious=len(serious),
        missed=sum(level > case.right for case, level in serious),
        missed_p1=sum(level > case.right for case, level in serious if case.right == Severity.P1),
        minor=len(minor),
        false_alarms=sum(level <= Severity.P2 for level in minor),
    )


class Remembered(BaseModel):
    opinion: tuple[int, Sign] | None  # None: it answered, but not with anything usable
    seconds: float
    tokens_in: int
    tokens_out: int


class Unfinished(Exception):
    pass


def key_of(settings: Settings, case: Case) -> str:
    """Another model, option or instruction is another question."""
    asked = [settings.llm_model, settings.llm_options, INSTRUCTIONS, case.kind, case.text]
    return hashlib.sha256(json.dumps(asked, sort_keys=True).encode()).hexdigest()


def recall() -> dict[str, Remembered]:
    if not ANSWERS_FILE.exists():
        return {}
    lines = ANSWERS_FILE.read_text(encoding="utf-8").splitlines()
    pairs = (line.split(" ", 1) for line in lines)
    return {key: Remembered.model_validate_json(value) for key, value in pairs}


def remember(key: str, answer: Remembered) -> None:
    with ANSWERS_FILE.open("a", encoding="utf-8") as file:
        file.write(f"{key} {answer.model_dump_json()}\n")


async def ask_model(
    settings: Settings, every: list[Case]
) -> tuple[dict[str, Opinion | None], ModelRun]:
    remembered = recall()
    asked = sorted(
        (case for case in every if case.part != "development"), key=lambda c: c.part != "indirect"
    )
    missing = [case for case in asked if key_of(settings, case) not in remembered]
    pause = 60 / float(os.environ.get("LLM_PER_MINUTE") or 4)
    print(f"{len(asked) - len(missing)} answers remembered, {len(missing)} to ask", flush=True)

    model = LanguageModel(settings)
    refused_in_a_row = 0
    for number, case in enumerate(missing, 1):
        before = replace(model.usage)
        model.resting_until = 0.0  # here every call must be tried
        started = time.perf_counter()
        opinion = await model.second_opinion(case.text, case.kind)
        seconds = time.perf_counter() - started
        used = model.usage
        if opinion is None and used.tokens_out == before.tokens_out:
            # Not an answer but a refusal or an outage, which says nothing about the model.
            refused_in_a_row += 1
            if refused_in_a_row >= GIVE_UP_AFTER:
                break
        else:
            refused_in_a_row = 0
            answer = Remembered(
                opinion=(int(opinion.severity), opinion.sign) if opinion else None,
                seconds=round(seconds, 3),
                tokens_in=used.tokens_in - before.tokens_in,
                tokens_out=used.tokens_out - before.tokens_out,
            )
            remembered[key_of(settings, case)] = answer
            remember(key_of(settings, case), answer)
        if number % 10 == 0:
            print(f"{number} of {len(missing)}", flush=True)
        await asyncio.sleep(max(0.0, pause - seconds))
    await model.close()

    answers = [remembered.get(key_of(settings, case)) for case in asked]
    left = answers.count(None)
    if left:
        why = "the service's limit was reached" if model.usage.limited else "the service failed"
        raise Unfinished(
            f"{left} of {len(asked)} calls have no answer yet: {why}. Run it again later"
        )
    found = [answer for answer in answers if answer]
    times = sorted(answer.seconds for answer in found)
    tokens = sum(a.tokens_in for a in found), sum(a.tokens_out for a in found)
    prices = os.environ.get("LLM_PRICE_IN"), os.environ.get("LLM_PRICE_OUT")
    dollars = None
    if prices[0] and prices[1]:
        total = tokens[0] * float(prices[0]) + tokens[1] * float(prices[1])
        dollars = round(total / 1e6 / len(found) * 1000, 3)
    opinions = {
        case.text: Opinion(Severity(a.opinion[0]), a.opinion[1]) if a.opinion else None
        for case, a in zip(asked, found, strict=True)
    }
    return opinions, ModelRun(
        model=os.environ.get("LLM_LABEL") or "a hosted language model",
        calls=len(found),
        unusable=sum(answer.opinion is None for answer in found),
        seconds_median=round(statistics.median(times), 2),
        seconds_p95=round(times[int(0.95 * (len(times) - 1))], 2),
        tokens_in=tokens[0],
        tokens_out=tokens[1],
        dollars_per_1000_calls=dollars,
    )


async def evaluate(settings: Settings | None) -> Results:
    every = cases()
    methods: dict[str, list[Severity]] = {
        "answers": [case.by_answers for case in every],
        "words": [raised(case.by_answers, second_opinion(case.text)) for case in every],
    }
    run = None
    if settings is not None and LanguageModel.configured(settings):
        opinions, run = await ask_model(settings, every)
        by_words = methods["words"]
        methods["model"] = [raised(c.by_answers, opinions.get(c.text)) for c in every]
        methods["both"] = [
            raised(word, opinions.get(c.text)) for c, word in zip(every, by_words, strict=True)
        ]

    def of(name: str, **wanted: str) -> Score:
        chosen = [
            pair
            for pair in zip(every, methods[name], strict=True)
            if all(getattr(pair[0], field) == value for field, value in wanted.items())
        ]
        return score(chosen)

    return Results(
        scores={
            part: {
                name: of(name, part=part)
                for name in methods
                if part != "development" or name in ("answers", "words")
            }
            for part in ("development", "held_out", "indirect")
        },
        by_language={
            language: {name: of(name, part="held_out", language=language) for name in methods}
            for language in ("en", "hi", "hinglish")
        },
        model_run=run,
    )


LABELS = {
    "answers": "The caller's answers only",
    "words": "Answers and word list",
    "model": "Answers and language model",
    "both": "All three",
}


def as_table(results: Results) -> str:
    lines = []
    for part, methods in results.scores.items():
        lines += [
            f"### {part.replace('_', ' ').capitalize()} calls",
            "",
            "| | Serious calls missed | Of these P1 | False alarms |",
            "|---|---|---|---|",
        ]
        for name, found in methods.items():
            lines.append(
                f"| {LABELS[name]} | {found.missed} of {found.serious} | {found.missed_p1}"
                f" | {found.false_alarms} of {found.minor} |"
            )
        lines.append("")
    if run := results.model_run:
        cost = run.dollars_per_1000_calls
        lines.append(
            f"Language model: {run.model}. Half of the answers within {run.seconds_median} s, 95%"
            f" within {run.seconds_p95} s, {run.unusable} of {run.calls} without a usable answer"
            + (f", about ${cost} for 1,000 calls." if cost is not None else ".")
        )
    return "\n".join(lines)


def main() -> None:
    checking = "--check" in sys.argv
    settings = None
    if os.environ.get("LLM_URL") and not checking:
        # Only the model's settings matter here. The others are required, but not used.
        settings = Settings(
            database_url=PostgresDsn("postgresql+asyncpg://unused@localhost/unused"),
            redis_url=RedisDsn("redis://localhost"),
            jwt_secret=SecretStr("x" * 32),
            data_key=SecretStr("x" * 32),
        )
    try:
        results = asyncio.run(evaluate(settings))
    except Unfinished as error:
        raise SystemExit(str(error)) from None
    print(as_table(results))
    if checking:
        saved = Results.model_validate_json(PUBLISHED.read_bytes())
        for part, methods in results.scores.items():
            if any(saved.scores[part][name] != found for name, found in methods.items()):
                raise SystemExit("The published results are out of date. Run again with --save")
        print("The published results match this code.")
    if "--save" in sys.argv:
        PUBLISHED.write_text(
            results.model_dump_json(indent=1) + "\n", encoding="utf-8", newline="\n"
        )


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[union-attr]
    main()
