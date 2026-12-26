import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ambulance, BedDouble, Check, MapPin, WifiOff } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { ApiError, api, type Incident, type LivePicture, type Place, type Sos } from "../api";
import { minutes } from "../geo";
import { LiveMap } from "../LiveMap";
import { useLivePicture, useNow } from "../live";
import { Updates } from "../Updates";
import { Button, Card, Journey, KindIcon, Loading, Problem, Stale } from "../ui";
import { KIND } from "../words";

const UNDO_SECONDS = 5;
const PLACES: Record<string, Place> = {
  "Central Station": { latitude: 26.92, longitude: 75.788 },
  "Old Market": { latitude: 26.924, longitude: 75.826 },
  "University Gate": { latitude: 26.888, longitude: 75.81 },
  "Lake Road": { latitude: 26.875, longitude: 75.835 },
};
const QUESTIONS = {
  awake: "Is the person awake?",
  breathing: "Are they breathing normally?",
  bleeding: "Is there heavy bleeding?",
} as const;
const ANSWERS = { yes: "Yes", no: "No", not_sure: "Not sure" } as const;

type Answers = Partial<Pick<Sos, keyof typeof QUESTIONS>>;

const isOver = (incident: Incident) => ["completed", "cancelled"].includes(incident.status);

export function Caller() {
  const [watching, setWatching] = useState<number | null>(null);
  const [closed, setClosed] = useState<number | null>(null);
  const [sentAt, setSentAt] = useState(0);
  const { picture, connected } = useLivePicture();
  const incidents = useQuery({
    queryKey: ["incidents"],
    queryFn: () => api.get<{ items: Incident[] }>("/incidents?limit=1"),
    // The live connection says when something changed. Asking is only the safety net.
    refetchInterval: connected ? 10_000 : 2000,
  });
  const latest = incidents.data?.items[0];
  const { refetch } = incidents;
  const live = picture?.incidents.find((incident) => incident.id === latest?.id);
  const news = `${live?.status} ${live?.unit_id} ${live?.hospital_id}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: news is what should trigger this
  useEffect(() => {
    refetch();
  }, [news, refetch]);

  useEffect(() => {
    // Found again after a reload, so a caller never loses sight of their request.
    if (latest && !isOver(latest)) setWatching(latest.id);
  }, [latest]);

  if (incidents.isPending) return <Loading>Loading…</Loading>;
  // Also after a reload: only the caller knows whether theirs really was the same emergency.
  const linked = latest?.duplicate_of != null && latest.id !== closed;
  if (latest && (!isOver(latest) || latest.id === watching || linked)) {
    return (
      <>
        <Stale failed={incidents.isError} />
        <Tracking
          incident={latest}
          picture={picture}
          connected={connected}
          sentAt={sentAt}
          onClose={() => {
            setWatching(null);
            setClosed(latest.id);
          }}
        />
      </>
    );
  }
  return <SosForm onSent={() => setSentAt(Date.now())} />;
}

function SosForm({ onSent }: { onSent: () => void }) {
  const queryClient = useQueryClient();
  const [place, setPlace] = useState("");
  const [answers, setAnswers] = useState<Answers>({});
  const [kind, setKind] = useState("");
  const [note, setNote] = useState("");
  const attempt = useRef({ body: "", key: "" });

  const send = useMutation({
    mutationFn: (body: Sos) => {
      // The same request keeps its key, so pressing SOS again after a lost reply cannot
      // create a second incident.
      const text = JSON.stringify(body);
      if (attempt.current.body !== text) attempt.current = { body: text, key: crypto.randomUUID() };
      return api.post<Incident>("/incidents", body, { "Idempotency-Key": attempt.current.key });
    },
    retry: (count, error) => count < 4 && !(error instanceof ApiError && error.status < 500),
    retryDelay: 1000,
    onSuccess: (incident) => {
      attempt.current = { body: "", key: "" };
      onSent();
      queryClient.setQueryData(["incidents"], { items: [incident] });
    },
  });

  const asked = [
    place,
    ...Object.keys(QUESTIONS).map((name) => answers[name as keyof Answers]),
    kind,
  ];
  const missing = asked.filter((answer) => !answer).length;
  const failed = send.error && (!(send.error instanceof ApiError) || send.error.status >= 500);

  return (
    <form
      className="mx-auto grid w-full max-w-2xl gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const where = PLACES[place];
        if (!where) return;
        const all = { ...answers, kind } as Pick<Sos, keyof typeof QUESTIONS | "kind">;
        send.mutate({ ...where, ...all, note: note.trim() || null });
      }}
    >
      <div>
        <h2 className="text-4xl font-bold">Get help</h2>
        <p className="mt-1 text-lg text-quiet">
          Five taps, then press SOS. If you do not know, choose “Not sure”.
        </p>
      </div>
      <Question legend="Where are you? (places in the demo city)" done={place !== ""}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Object.keys(PLACES).map((name) => (
            <Choice key={name} group="place" picked={place === name} onPick={() => setPlace(name)}>
              <MapPin aria-hidden="true" className="size-5" />
              {name}
            </Choice>
          ))}
        </div>
      </Question>
      <Question legend="What happened?" done={kind !== ""}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {(Object.keys(KIND) as Sos["kind"][]).map((name) => (
            <Choice key={name} group="kind" picked={kind === name} onPick={() => setKind(name)}>
              <KindIcon kind={name} className="size-6" />
              {KIND[name]}
            </Choice>
          ))}
        </div>
      </Question>
      {Object.entries(QUESTIONS).map(([name, question]) => (
        <Question key={name} legend={question} done={answers[name as keyof Answers] !== undefined}>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(ANSWERS).map(([value, text]) => (
              <Choice
                key={value}
                group={name}
                picked={answers[name as keyof Answers] === value}
                onPick={() => setAnswers({ ...answers, [name]: value })}
              >
                {text}
              </Choice>
            ))}
          </div>
        </Question>
      ))}
      <label className="grid gap-2 text-lg font-semibold">
        Anything the crew should know? (optional)
        <textarea
          maxLength={500}
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="rounded-lg border border-edge bg-card p-3 text-base font-normal"
        />
      </label>
      {failed ? (
        <div role="alert" className="animate-enter rounded-xl border-2 border-alarm bg-card p-4">
          <p className="text-xl font-bold text-critical">Your request was not sent.</p>
          <p>
            Do not wait for this app. Phone your local emergency number now, then try again here if
            you can.
          </p>
        </div>
      ) : (
        <Problem error={send.error} />
      )}
      <div className="sticky bottom-0 -mx-4 grid gap-2 border-t border-line bg-page px-4 pt-3 pb-4 sm:mx-0 sm:px-0">
        <p className="text-center text-quiet">
          {missing === 0
            ? "Ready to send"
            : `${missing} ${missing === 1 ? "answer" : "answers"} left`}
        </p>
        <Button
          type="submit"
          tone="danger"
          className="min-h-18 rounded-2xl font-sign text-3xl"
          disabled={send.isPending}
        >
          {send.isPending ? "Sending…" : "Send SOS"}
        </Button>
      </div>
    </form>
  );
}

function Question({ legend, done, children }: QuestionProps) {
  return (
    <fieldset>
      <legend className="mb-2 flex items-center gap-2 text-lg font-semibold">
        {legend}
        {done && <Check aria-hidden="true" className="size-5 animate-enter text-good" />}
      </legend>
      {children}
    </fieldset>
  );
}
type QuestionProps = { legend: string; done: boolean; children: ReactNode };

/** A radio button as a large tile, for a shaking thumb. */
function Choice({ group, picked, onPick, children }: ChoiceProps) {
  return (
    <label className="relative flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-edge bg-card px-2 py-2.5 text-center leading-tight font-semibold transition active:scale-[0.97] has-checked:border-pick has-checked:bg-[#10211f] has-checked:text-pick has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-trip">
      <input
        type="radio"
        name={group}
        required
        className="absolute inset-0 cursor-pointer opacity-0"
        checked={picked}
        onChange={onPick}
      />
      {children}
    </label>
  );
}
type ChoiceProps = { group: string; picked: boolean; onPick: () => void; children: ReactNode };

function explain(incident: Incident): [string, string] {
  const waiting = incident.status === "requested" || incident.status === "offered";
  if (incident.duplicate_of !== null) {
    return [
      "Someone has already reported this",
      "Help is on the way for that call. If yours is a different emergency, press the button now.",
    ];
  }
  if (waiting && incident.diverted) {
    return [
      "Sending another ambulance",
      "Yours was called to someone in mortal danger nearby. You keep your place and your bed.",
    ];
  }
  if (waiting && incident.replacing) {
    return [
      "Sending another ambulance",
      incident.patient_aboard
        ? "Your ambulance had to stop. Stay inside: another one is coming to you."
        : "The first ambulance had a problem. Your place and hospital bed are kept.",
    ];
  }
  switch (incident.status) {
    case "requested":
    case "offered":
      return ["Finding an ambulance", "Your request is saved. Keep this screen open."];
    case "accepted":
      return ["An ambulance is on the way", "Stay with the person if it is safe."];
    case "at_pickup":
      return ["The ambulance has arrived", "The crew is with you."];
    case "to_hospital":
      return ["On the way to hospital", "The hospital knows you are coming."];
    case "completed":
      return ["Arrived at hospital", "This request is finished."];
    case "cancelled":
      return ["Request cancelled", "No ambulance is coming."];
  }
}

type TrackingProps = {
  incident: Incident;
  picture: LivePicture | null;
  connected: boolean;
  sentAt: number;
  onClose: () => void;
};

function Arrival({ incident, picture, connected }: Omit<TrackingProps, "sentAt" | "onClose">) {
  const live = picture?.incidents.find((one) => one.id === incident.id);
  const unit = picture?.units.find((one) => one.id === live?.unit_id);
  if (!connected) {
    return (
      <p className="flex items-center gap-2 font-semibold text-warning">
        <WifiOff aria-hidden="true" className="size-5 shrink-0" />
        Live updates paused. Your request is safe. Reconnecting…
      </p>
    );
  }
  if (unit && unit.seen_seconds_ago > 30) {
    return (
      <p className="font-semibold text-warning">
        No signal from the ambulance for {unit.seen_seconds_ago} seconds. The dispatcher is told if
        this goes on.
      </p>
    );
  }
  if (!live || live.eta_seconds === null) return null;
  return (
    <p className="flex flex-wrap items-baseline gap-x-3">
      <strong className="font-sign text-7xl leading-none text-good">
        {minutes(live.eta_seconds)}
      </strong>{" "}
      <span className="text-lg text-quiet">
        {live.status === "to_hospital" ? "to the hospital" : "until it reaches you"}
      </span>
    </p>
  );
}

function Tracking({ incident, picture, connected, sentAt, onClose }: TrackingProps) {
  const queryClient = useQueryClient();
  const now = useNow(500);
  const [sure, setSure] = useState(false);
  const cancel = useMutation({
    mutationFn: () => api.post<Incident>(`/incidents/${incident.id}/cancel`),
    onSuccess: (updated) => queryClient.setQueryData(["incidents"], { items: [updated] }),
  });

  const different = useMutation({
    mutationFn: () => api.post<Incident>(`/incidents/${incident.id}/not-duplicate`),
    onSuccess: (updated) => queryClient.setQueryData(["incidents"], { items: [updated] }),
  });

  const [title, detail] = explain(incident);
  const undo = Math.ceil(UNDO_SECONDS - (now - sentAt) / 1000);
  const canCancel =
    !isOver(incident) && incident.status !== "to_hospital" && !incident.patient_aboard;

  const showMap = !isOver(incident) && incident.unit !== null && incident.status !== "offered";
  const searching = ["requested", "offered"].includes(incident.status);
  return (
    <div
      className={`grid items-start gap-5 ${showMap ? "lg:grid-cols-[26rem_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr]" : "mx-auto w-full max-w-2xl"}`}
    >
      <Card className="gap-5">
        <div role="status">
          <h2 className="text-3xl font-bold">{title}</h2>
          <p className="mt-1 text-lg text-quiet">{detail}</p>
        </div>
        {!isOver(incident) && (
          <Arrival incident={incident} picture={picture} connected={connected} />
        )}
        {searching && <Searching />}
        <Journey status={incident.status} art />
        {(incident.unit || incident.hospital) && (
          <dl className="grid gap-3 rounded-lg bg-sunk p-4">
            {incident.unit && (
              <Fact icon={<Ambulance aria-hidden="true" />} name="Ambulance">
                {incident.unit}
              </Fact>
            )}
            {incident.hospital && (
              <Fact
                icon={<BedDouble aria-hidden="true" />}
                name={isOver(incident) ? "Hospital" : "Hospital, with a bed held for you"}
              >
                {incident.hospital}
              </Fact>
            )}
          </dl>
        )}
        {incident.duplicate_of !== null && (
          <Button
            tone="danger"
            className="min-h-14 text-lg"
            disabled={different.isPending}
            onClick={() => different.mutate()}
          >
            Mine is a different emergency
          </Button>
        )}
        <Problem error={cancel.error ?? different.error} />
        {isOver(incident) && <Button onClick={onClose}>Close</Button>}
        {canCancel && undo > 0 && (
          <Button onClick={() => cancel.mutate()} disabled={cancel.isPending}>
            Undo ({undo})
          </Button>
        )}
        {canCancel &&
          undo <= 0 &&
          (sure ? (
            <div className="grid grid-cols-2 gap-2">
              <Button tone="danger" onClick={() => cancel.mutate()} disabled={cancel.isPending}>
                Yes, cancel
              </Button>
              <Button onClick={() => setSure(false)}>Keep it</Button>
            </div>
          ) : (
            <Button tone="quiet" className="text-quiet" onClick={() => setSure(true)}>
              Cancel request
            </Button>
          ))}
      </Card>
      {showMap && (
        <div className="h-80 overflow-hidden rounded-xl border border-line bg-card lg:sticky lg:top-5 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:h-[calc(100dvh-9rem)]">
          <LiveMap picture={picture} selected={incident.id} />
        </div>
      )}
      {(searching || incident.status === "accepted") && !incident.patient_aboard && <GetReady />}
      <Updates />
    </div>
  );
}

function Fact({ icon, name, children }: { icon: ReactNode; name: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 [&_svg]:row-span-2 [&_svg]:size-6 [&_svg]:text-quiet">
      {icon}
      <dt className="text-sm text-quiet">{name}</dt>
      <dd className="col-start-2 text-lg font-semibold">{children}</dd>
    </div>
  );
}

function Searching() {
  return (
    <div aria-hidden="true" className="relative h-1.5 overflow-hidden rounded-full bg-line">
      <div className="absolute inset-y-0 w-[30%] animate-search rounded-full bg-good" />
    </div>
  );
}

/** Practical things only. Medical advice belongs to the crew. */
function GetReady() {
  return (
    <Card title="While you wait">
      <ul className="grid gap-2">
        {[
          "Keep your phone on and near you",
          "Open the gate or the door",
          "Ask someone to wave to the ambulance",
          "Collect any medicines the person takes",
        ].map((step) => (
          <li key={step} className="flex items-start gap-3">
            <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-good" />
            {step}
          </li>
        ))}
      </ul>
    </Card>
  );
}
