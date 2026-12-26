# Measuring triage

244 invented calls in English, Hindi, and Hindi in Latin letters, each with the severity it should
get. No real call is among them, and nobody medical has checked them. The numbers show how the parts
of this system compare, **not** how safe they would be for real patients.

```
cd backend
uv run python -m app.triage.evaluate          # rules and word list
uv run python -m app.triage.evaluate --check  # fails if the numbers below are out of date
```

With `LLM_URL`, `LLM_MODEL` and `LLM_KEY` set, the language model takes part too. That sends the
invented calls to the service, and may cost money.

## Results

A serious call is P1 or P2. It counts as missed when it was judged less serious than it is.

**Development calls**

| | Serious calls missed | Of these P1 | False alarms |
|---|---|---|---|
| The caller's answers only | 45 of 57 | 24 | 0 of 51 |
| Answers and word list | 0 of 57 | 0 | 0 of 51 |

**Held out calls**

| | Serious calls missed | Of these P1 | False alarms |
|---|---|---|---|
| The caller's answers only | 48 of 57 | 21 | 0 of 51 |
| Answers and word list | 2 of 57 | 2 | 0 of 51 |
| Answers and language model | 2 of 57 | 2 | 0 of 51 |
| All three | **0 of 57** | 0 | 0 of 51 |

**Indirect calls**

| | Serious calls missed | Of these P1 | False alarms |
|---|---|---|---|
| The caller's answers only | 19 of 20 | 10 | 0 of 8 |
| Answers and word list | 19 of 20 | 10 | 3 of 8 |
| Answers and language model | **4 of 20** | 1 | 0 of 8 |
| All three | 4 of 20 | 1 | 3 of 8 |

The language model was an open one with 120 billion parameters, asked once for each of the 136
held-out and indirect calls. Half of its answers came within 0.48 seconds and 95% within 0.67. Every
answer was usable, and 1,000 calls would cost about $0.22.

**What it adds.** On plain wording it misses as many as the word list, but not the same ones, so
together they miss none. When danger is described indirectly it finds 15 calls more than the word
list, and it is not fooled by "had a stroke last year, needs a lift".

**What it still misses.** The four indirect calls it judged too mild:

- "it feels like an elephant is on him and his shirt is wet through", in English and in Hinglish. This
  is how many people describe a heart attack.
- "There was a rope around his neck, we have just taken him down", in Hinglish. This is the one P1.
- Confused speech since the morning and a cup slipping from one hand, in Hinglish: signs of a stroke.

Three of the four are in Hindi written with Latin letters. Its instructions were not changed after
seeing this. That would make the numbers better and the test worthless.

## How to read this

- **Development calls** were used to improve the word list, so their result proves nothing.
- **Held-out calls** were not looked at before measuring. Hindi calls are translations of English
  ones, and stay on the same side of the split. Still, one person wrote both the calls and the list,
  and uses the same words in both. Real callers would not.
- **Indirect calls** were written to be hard: "it feels like an elephant is on him". They were never
  used to improve anything. They are the more honest picture of a word list.
- The answers that callers press were made to miss a lot, because that is the situation a second
  opinion is for. So the first row is worse than it would be with careful callers.
