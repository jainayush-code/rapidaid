import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Ban,
  ChevronDown,
  FileText,
  Gauge,
  type LucideIcon,
  Repeat2,
  Siren,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import {
  api,
  type Decision,
  type Incident,
  type LiveAlert,
  type LiveIncident,
  type LivePicture,
} from "../api";
import { minutes } from "../geo";
import { LiveMap } from "../LiveMap";
import { useLivePicture, useNow } from "../live";
import { ResponseReport } from "../ResponseReport";
import {
  Button,
  Card,
  Field,
  Journey,
  KindIcon,
  LiveDot,
  Loading,
  MedicalNote,
  Problem,
  Select,
  Severity,
} from "../ui";
import { ALERT, KIND, OUTCOME, RAISED_BY, SIGN, STATUS, time, when } from "../words";
import { Comparison } from "./Comparison";

function clock(from: string, to: string) {
  const seconds = Math.max(0, Math.floor((Date.parse(to) - Date.parse(from)) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export const SECTIONS = {
  live: "Live city",
  reports: "Reports",
  strategies: "Compare strategies",
} as const;
export type Section = keyof typeof SECTIONS;

export function ControlRoom({ section }: { section: Section }) {
  if (section === "live") return <LiveCity />;
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-5">
      {section === "strategies" ? (
        <Comparison />
      ) : (
        <>
          <ResponseReport />
          <Finished />
        </>
      )}
    </div>
  );
}

function LiveCity() {
  const { picture, connected } = useLivePicture();
  const [chosen, setChosen] = useState<number | null>(null);
  if (!picture) return <Loading>Connecting to the live city…</Loading>;

  const incidents = picture.incidents;
  const selected = incidents.find((one) => one.id === chosen) ?? incidents[0] ?? null;
  return (
    <div className="grid gap-3 lg:min-h-0 lg:grid-cols-[19rem_minmax(0,1fr)_21rem] xl:grid-cols-[21rem_minmax(0,1fr)_23rem]">
      <div className="order-2 grid content-start gap-3 lg:order-none lg:min-h-0 lg:grid-rows-[auto_auto_minmax(0,1fr)] lg:content-stretch">
        <Summary picture={picture} connected={connected} />
        <Surge picture={picture} />
        <Pane title={`Incident queue (${incidents.length})`}>
          {incidents.length === 0 && (
            <p className="px-1 text-quiet">Nothing is open. New cases appear here by themselves.</p>
          )}
          <ul className="grid gap-2">
            {incidents.map((incident) => (
              <li key={incident.id} className="animate-enter">
                <QueueItem
                  incident={incident}
                  at={picture.at}
                  selected={incident.id === selected?.id}
                  onSelect={() => setChosen(incident.id)}
                />
              </li>
            ))}
          </ul>
        </Pane>
      </div>
      <section
        aria-label="Live map"
        className="relative h-[60vh] overflow-hidden rounded-xl border border-line bg-card lg:h-auto lg:min-h-0"
      >
        <LiveMap picture={picture} selected={selected?.id} onSelect={setChosen} />
        <Alerts alerts={picture.alerts} at={picture.at} onOpen={setChosen} />
        <Legend />
      </section>
      <div className="order-3 grid lg:order-none lg:min-h-0">
        {selected ? (
          <Details key={selected.id} incident={selected} onOpen={setChosen} />
        ) : (
          <Pane title="Details">
            <p className="px-1 text-quiet">Choose an incident to see it here.</p>
          </Pane>
        )}
      </div>
    </div>
  );
}

/** A panel with its own scrolling, so the map and the queue never leave the screen. */
function Pane({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="flex min-h-0 flex-col rounded-xl border border-line bg-card">
      <h2 className="border-b border-line px-4 py-3 text-lg font-bold">{title}</h2>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: scrolling must work from the keyboard */}
      <div tabIndex={0} className="min-h-0 flex-1 overflow-y-auto p-3">
        {children}
      </div>
    </section>
  );
}

function Legend() {
  const items: [string, string][] = [
    ["bg-[#00936a]", "Free unit"],
    ["bg-[#1f5fd0]", "On a trip"],
    ["bg-[#7b8d94]", "No signal"],
    ["bg-[#c4201d]", "P1 case"],
    ["bg-[#ff8f45]", "P2 case"],
  ];
  return (
    <div className="absolute bottom-3 left-3 hidden max-w-[70%] rounded-lg bg-card/95 px-3 py-2 text-sm shadow-lg sm:block">
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {items.map(([colour, name]) => (
          <li key={name} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-3 rounded-full ${colour}`} />
            {name}
          </li>
        ))}
      </ul>
      <p className="text-quiet">The dashed line shows direction, not the road.</p>
    </div>
  );
}

function Summary({ picture, connected }: { picture: LivePicture; connected: boolean }) {
  const now = useNow(1000);
  const [received, setReceived] = useState({ at: picture.at, when: now });
  if (received.at !== picture.at) setReceived({ at: picture.at, when: Date.now() });
  const waiting = picture.incidents.filter((one) => ["requested", "offered"].includes(one.status));
  const free = picture.units.filter((unit) => unit.status === "available");
  const reachable = free.filter((unit) => unit.seen_seconds_ago <= 30);
  return (
    <section aria-label="Summary" className="grid gap-2 rounded-xl border border-line bg-card p-3">
      <div className="grid grid-cols-3 gap-2">
        <Figure name="Waiting" value={waiting.length} tone={waiting.length ? "text-warning" : ""} />
        <Figure name="On a trip" value={picture.incidents.length - waiting.length} />
        <Figure
          name="Free units"
          value={reachable.length}
          tone={reachable.length ? "text-good" : "text-critical"}
        />
      </div>
      <p
        role="status"
        className={`flex items-center gap-2 px-1 text-sm font-semibold ${connected ? "text-good" : "text-warning"}`}
      >
        <LiveDot on={connected} />
        {connected ? (
          <span>Live</span>
        ) : (
          <span>
            Connection lost. Showing the city as it was{" "}
            {Math.max(1, Math.round((now - received.when) / 1000))} seconds ago. Reconnecting…
          </span>
        )}
      </p>
    </section>
  );
}

function Figure({ name, value, tone = "" }: { name: string; value: number; tone?: string }) {
  return (
    <p className="flex flex-col-reverse rounded-lg bg-sunk px-3 py-2">
      <span className="text-sm text-quiet">{name}</span>{" "}
      <strong className={`font-sign text-3xl leading-none ${tone}`}>{value}</strong>
    </p>
  );
}

function Surge({ picture }: { picture: LivePicture }) {
  const change = useMutation({
    mutationFn: (surge: boolean) => api.put("/city/mode", { surge }),
  });
  const waiting = picture.incidents.filter((one) => one.status === "requested").length;
  const free = picture.units.filter(
    (unit) => unit.status === "available" && unit.seen_seconds_ago <= 30,
  ).length;
  const suggested = !picture.surge && waiting > 1 && waiting > free;
  return (
    <section
      aria-label="Surge mode"
      className={`grid gap-2 rounded-xl border bg-card p-3 ${picture.surge || suggested ? "border-warning" : "border-line"}`}
    >
      <p className="px-1 text-sm">
        <strong className="text-base">Surge mode is {picture.surge ? "on" : "off"}.</strong>{" "}
        <span className="text-quiet">
          {picture.surge
            ? "All waiting cases are matched together, P1 first."
            : suggested
              ? `${waiting} cases are waiting for ${free} free unit(s). Surge mode shares units out better.`
              : "Cases are served one by one. Turn it on when many wait at once."}
        </span>
      </p>
      <Problem error={change.error} />
      <Button
        icon={Zap}
        tone={suggested ? "main" : "plain"}
        disabled={change.isPending}
        onClick={() => change.mutate(!picture.surge)}
      >
        {picture.surge ? "Turn off surge mode" : "Turn on surge mode"}
      </Button>
    </section>
  );
}

type AlertsProps = { alerts: LiveAlert[]; at: string; onOpen: (incident: number) => void };

function Alerts({ alerts, at, onOpen }: AlertsProps) {
  const acknowledge = useMutation({
    mutationFn: (id: number) => api.post(`/alerts/${id}/acknowledge`),
  });
  if (alerts.length === 0) return null;
  return (
    <section
      aria-label="Alerts"
      className="absolute inset-x-3 top-3 mr-12 max-h-[45%] animate-enter overflow-y-auto rounded-xl border-2 border-alarm bg-card p-3 shadow-xl"
    >
      <h2 className="flex items-center gap-2 font-bold text-critical">
        <Siren aria-hidden="true" className="size-5" />
        Needs attention ({alerts.length})
      </h2>
      <ul className="mt-1 grid gap-1">
        {alerts.map((alert) => (
          <li key={alert.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span role="alert">
              <strong>#{alert.incident_id}</strong> {ALERT[alert.kind]}
            </span>
            <span className="text-sm text-quiet">for {clock(alert.created_at, at)}</span>
            <span className="ml-auto flex items-center gap-1">
              <Button tone="quiet" onClick={() => onOpen(alert.incident_id)}>
                Open
              </Button>
              {alert.acknowledged_at ? (
                <span className="px-3 text-quiet">Being handled</span>
              ) : (
                <Button
                  tone="main"
                  disabled={acknowledge.isPending}
                  onClick={() => acknowledge.mutate(alert.id)}
                >
                  I am on it
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
      <Problem error={acknowledge.error} />
    </section>
  );
}

type ItemProps = { incident: LiveIncident; at: string; selected: boolean; onSelect: () => void };

function QueueItem({ incident, at, selected, onSelect }: ItemProps) {
  const waiting = ["requested", "offered"].includes(incident.status);
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`grid w-full gap-1.5 rounded-lg border-2 p-3 text-left transition hover:border-edge ${selected ? "border-pick! bg-sunk" : "border-line"}`}
    >
      <span className="flex items-center gap-2 font-semibold">
        <Severity level={incident.severity} /> #{incident.id}{" "}
        <span className="flex min-w-0 items-center gap-1.5">
          <KindIcon kind={incident.kind} className="size-4 text-quiet" />
          <span className="truncate">{KIND[incident.kind]}</span>
        </span>
      </span>{" "}
      <span className="flex items-baseline justify-between gap-2 text-sm">
        <span className={waiting ? "font-semibold text-warning" : "text-quiet"}>
          {STATUS[incident.status]}
        </span>
        <span className="font-sign text-lg leading-none font-bold">
          {waiting
            ? clock(incident.waiting_since, at)
            : incident.eta_seconds !== null && minutes(incident.eta_seconds)}
        </span>
      </span>
      {incident.maybe_duplicate_of !== null && (
        <span className="text-sm font-semibold text-warning">
          Maybe the same as #{incident.maybe_duplicate_of}
        </span>
      )}
    </button>
  );
}

type DetailsProps = { incident: LiveIncident; onOpen: (incident: number) => void };

function Details({ incident, onOpen }: DetailsProps) {
  const raisedBy = RAISED_BY[incident.severity_source];
  const decisions = useDecisions(incident.id, `${incident.status}-${incident.unit_id}`);
  const note = useMutation({
    mutationFn: () => api.get<{ note: string | null }>(`/incidents/${incident.id}/note`),
  });
  return (
    <Pane
      title={
        <span className="flex items-center gap-3">
          <Severity level={incident.severity} large />
          <span className="min-w-0">
            <span className="block text-xl leading-tight">
              #{incident.id} {KIND[incident.kind]}
            </span>
            <span className="block font-sans text-sm font-normal text-quiet">
              {STATUS[incident.status]}
            </span>
          </span>
        </span>
      }
    >
      <div className="grid gap-4">
        <Journey status={incident.status} />
        {raisedBy && (
          <p className="rounded-lg bg-sunk px-3 py-2 text-sm">
            {raisedBy}
            {incident.severity_sign && `: ${SIGN[incident.severity_sign]}`}.
          </p>
        )}
        {incident.maybe_duplicate_of !== null && (
          <MaybeDuplicate
            id={incident.id}
            other={incident.maybe_duplicate_of}
            canClose={["requested", "offered", "accepted"].includes(incident.status)}
            onOpen={onOpen}
          />
        )}
        {incident.diverted && incident.unit_id === null && (
          <Warning>
            Its unit was called back for a P1. It keeps its bed and its place in the queue.
          </Warning>
        )}
        {incident.patient_aboard && (
          <Warning>
            The patient is in a stopped ambulance. The replacement collects them there.
          </Warning>
        )}
        <dl className="grid grid-cols-2 gap-2 *:rounded-lg *:bg-sunk *:px-3 *:py-2">
          <div>
            <dt className="text-sm text-quiet">Unit</dt>
            <dd className="font-sign text-2xl font-bold">{incident.unit ?? "None yet"}</dd>
          </div>
          <div>
            <dt className="text-sm text-quiet">Arrives in</dt>
            <dd className="font-sign text-2xl font-bold">
              {incident.eta_seconds === null ? "Not driving" : minutes(incident.eta_seconds)}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-sm text-quiet">Hospital</dt>
            <dd className="font-semibold">
              {incident.hospital ? `${incident.hospital}, bed held` : "No free bed yet"}
            </dd>
          </div>
        </dl>
        {note.data ? (
          <MedicalNote note={note.data.note} />
        ) : (
          <Button icon={FileText} disabled={note.isPending} onClick={() => note.mutate()}>
            Read medical note
          </Button>
        )}
        <Actions incident={incident} />
        <Problem error={note.error ?? decisions.error} />
        <History sent={incident.created_at} decisions={decisions.data} />
      </div>
    </Pane>
  );
}

function Warning({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 font-semibold text-warning">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      {children}
    </p>
  );
}

type DuplicateProps = {
  id: number;
  other: number;
  canClose: boolean;
  onOpen: (incident: number) => void;
};

function MaybeDuplicate({ id, other, canClose, onOpen }: DuplicateProps) {
  const answer = useMutation({
    mutationFn: (same: boolean) =>
      same
        ? api.post(`/incidents/${id}/duplicate`, { of: other })
        : api.post(`/incidents/${id}/not-duplicate`),
    onSuccess: (_, same) => same && onOpen(other),
  });
  return (
    <section
      aria-label="Possible duplicate"
      className="grid animate-enter gap-2 rounded-lg border border-warning p-3"
    >
      <p>
        <strong>Is this the same patient as #{other}?</strong> The reports are close together in
        place, time and words. If you are not sure, keep both.
      </p>
      <Button onClick={() => onOpen(other)}>Look at #{other}</Button>
      <Button disabled={answer.isPending} onClick={() => answer.mutate(false)}>
        No, different patients
      </Button>
      {canClose && (
        <Button disabled={answer.isPending} onClick={() => answer.mutate(true)}>
          Yes, close #{id}
        </Button>
      )}
      <Problem error={answer.error} />
    </section>
  );
}

function useDecisions(incident: number, version: string) {
  return useQuery({
    queryKey: ["decisions", incident, version],
    queryFn: () => api.get<Decision[]>(`/incidents/${incident}/decisions`),
    placeholderData: (previous) => previous,
  });
}

function Actions({ incident }: { incident: LiveIncident }) {
  const queryClient = useQueryClient();
  const [doing, setDoing] = useState<"reassign" | "severity" | "cancel" | null>(null);
  const [level, setLevel] = useState("");
  const [reason, setReason] = useState("");
  const act = useMutation({
    mutationFn: () =>
      doing === "reassign"
        ? api.post(`/incidents/${incident.id}/reassign`, { reason })
        : doing === "severity"
          ? api.put(`/incidents/${incident.id}/severity`, { severity: Number(level), reason })
          : api.post(`/incidents/${incident.id}/cancel`),
    onSuccess: () => {
      setDoing(null);
      setReason("");
      queryClient.invalidateQueries();
    },
  });
  const canCancel = incident.status !== "to_hospital";
  if (doing === null) {
    const choices: ["reassign" | "severity" | "cancel", string, LucideIcon][] = [];
    if (incident.unit_id !== null) choices.push(["reassign", "Replace this unit", Repeat2]);
    choices.push(["severity", "Change severity", Gauge]);
    if (canCancel) choices.push(["cancel", "Cancel incident", Ban]);
    return (
      <div className="grid divide-y divide-line rounded-lg border border-line">
        {choices.map(([name, text, icon]) => (
          <Button
            key={name}
            tone="quiet"
            icon={icon}
            className="justify-start"
            onClick={() => setDoing(name)}
          >
            {text}
            <ArrowRight aria-hidden="true" className="ml-auto size-4 text-quiet" />
          </Button>
        ))}
      </div>
    );
  }
  return (
    <form
      className="grid animate-enter gap-3 rounded-lg border border-edge bg-sunk p-3"
      onSubmit={(event) => {
        event.preventDefault();
        act.mutate();
      }}
    >
      {doing === "reassign" ? (
        <Field
          label={`Why replace ${incident.unit}?`}
          required
          minLength={3}
          maxLength={200}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      ) : doing === "severity" ? (
        <>
          <Select
            label="New severity"
            value={level}
            onChange={setLevel}
            options={{ 1: "P1, life in danger", 2: "P2, serious", 3: "P3, can wait", 4: "P4" }}
          />
          <Field
            label="Why?"
            required
            minLength={3}
            maxLength={200}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </>
      ) : (
        <p>Cancel #{incident.id}? No ambulance will go.</p>
      )}
      <Problem error={act.error} />
      <div className="grid grid-cols-2 gap-2">
        <Button type="submit" tone="danger" disabled={act.isPending}>
          {doing === "reassign" ? "Replace" : doing === "severity" ? "Change" : "Yes, cancel"}
        </Button>
        <Button
          onClick={() => {
            act.reset();
            setDoing(null);
          }}
        >
          Go back
        </Button>
      </div>
    </form>
  );
}

function History({ sent, decisions }: { sent: string; decisions: Decision[] | undefined }) {
  return (
    <div className="grid gap-3">
      <h3 className="text-lg font-bold">What happened</h3>
      <ol className="ml-2 grid gap-4 border-l-2 border-line pl-5 *:relative *:before:absolute *:before:top-1.5 *:before:-left-[1.7rem] *:before:size-3 *:before:rounded-full *:before:bg-edge">
        {decisions?.map((decision) => (
          <li key={decision.created_at}>
            <p>
              <strong>{decision.unit}</strong>
              {decision.outcome && `: ${OUTCOME[decision.outcome]}`}
            </p>
            <p className="text-sm text-quiet">{time(decision.created_at)}</p>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {decision.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
            <details className="group mt-1 text-sm">
              <summary className="flex min-h-8 list-none items-center gap-1 font-semibold">
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 transition group-open:rotate-180"
                />
                Units compared ({decision.considered.length})
              </summary>
              <ul className="grid gap-1">
                {decision.considered.map((unit) => (
                  <li key={unit.unit}>
                    <strong>{unit.unit}</strong>, {unit.equipment}, {minutes(unit.travel_seconds)}:{" "}
                    {unit.note}
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
        <li className="text-sm text-quiet">SOS saved {time(sent)}</li>
      </ol>
    </div>
  );
}

function Finished() {
  const recent = useQuery({
    queryKey: ["incidents"],
    queryFn: () => api.get<{ items: Incident[] }>("/incidents?limit=50"),
    refetchInterval: 10_000,
  });
  const over = (recent.data?.items ?? []).filter((one) =>
    ["completed", "cancelled"].includes(one.status),
  );
  if (over.length === 0) return null;
  return (
    <Card title="Recently finished">
      <ul>
        {over.slice(0, 10).map((incident) => (
          <FinishedItem key={incident.id} incident={incident} />
        ))}
      </ul>
    </Card>
  );
}

function FinishedItem({ incident }: { incident: Incident }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="grid gap-2 border-t border-line py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Severity level={incident.severity} />
        <strong>
          #{incident.id} {KIND[incident.kind]}
        </strong>
        <span>{STATUS[incident.status]}</span>
        <span className="text-sm text-quiet">
          {when(incident.created_at)}. {incident.unit ? `Unit ${incident.unit}. ` : ""}
          {incident.hospital ?? ""}
        </span>
        <Button
          tone="quiet"
          className="ml-auto"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide" : "What happened"}
        </Button>
      </div>
      {open && <FinishedHistory incident={incident} />}
    </li>
  );
}

function FinishedHistory({ incident }: { incident: Incident }) {
  const decisions = useDecisions(incident.id, incident.status);
  if (decisions.error) return <Problem error={decisions.error} />;
  return <History sent={incident.created_at} decisions={decisions.data} />;
}
