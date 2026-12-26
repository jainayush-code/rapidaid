import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  BedDouble,
  Check,
  FileText,
  Pause,
  Play,
  Power,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { AmbulanceArt } from "../Art";
import { ApiError, api, type Place, type Step, type Trip, type Unit } from "../api";
import { metresBetween, minutes, moveTowards } from "../geo";
import { LiveMap, type MapPicture } from "../LiveMap";
import { useNow, useSocket } from "../live";
import { Button, KindIcon, LiveDot, Loading, MedicalNote, Problem, Severity, Stale } from "../ui";
import { KIND } from "../words";

const FALLBACK: Place = { latitude: 26.91, longitude: 75.79 };
const REPORT_EVERY = 2000;
const REPORT_WITHOUT_SOCKET = 10_000; // dispatch ignores units silent for 30 seconds
const DEMO_METRES_PER_SECOND = 150; // about 18 times city speed, to keep a demo short

type Spot = Place & { left: number };

const goalOf = (trip: Trip): Place | null =>
  trip.status === "accepted" ? trip : trip.status === "to_hospital" ? trip.hospital : null;

export function Driver() {
  const queryClient = useQueryClient();
  const refetch = () => {
    queryClient.invalidateQueries({ queryKey: ["unit"] });
    queryClient.invalidateQueries({ queryKey: ["trip"] });
  };
  const [connected, setConnected] = useState(false);
  const unit = useQuery({
    queryKey: ["unit"],
    queryFn: () => api.get<Unit>("/ambulances/mine"),
    refetchInterval: connected ? 10_000 : 2000,
    retry: (count, error) => count < 3 && !(error instanceof ApiError),
  });
  const trip = useQuery({
    queryKey: ["trip"],
    queryFn: () => api.get<Trip | null>("/trips/current"),
    // The gateway says when a trip changes. Asking is only the safety net.
    refetchInterval: connected ? 10_000 : 1500,
  });

  const position = useRef<Place | null>(null);
  if (position.current === null && unit.data) {
    const { latitude, longitude } = unit.data;
    position.current = latitude === null || longitude === null ? FALLBACK : { latitude, longitude };
  }
  const working = unit.data !== undefined && unit.data.status !== "offline";
  const report = useRef(() => {});
  const socket = useSocket(
    working ? "/ws/driver" : null,
    10_000,
    (message) => {
      if ((message as { trip?: string }).trip === "changed") refetch();
    },
    () => {
      report.current(); // appear on the map at once, and find out what was missed
      refetch();
    },
  );
  report.current = () => socket.send(position.current);
  useEffect(() => setConnected(socket.connected), [socket.connected]);
  useEffect(() => {
    if (!working) return;
    const timer = setInterval(() => report.current(), REPORT_EVERY);
    return () => clearInterval(timer);
  }, [working]);
  useEffect(() => {
    if (!working || socket.connected) return;
    // Without the live connection, still tell the API where we are, only less often.
    const tell = () => api.post("/ambulances/mine/position", position.current).catch(() => {});
    tell();
    const timer = setInterval(tell, REPORT_WITHOUT_SOCKET);
    return () => clearInterval(timer);
  }, [working, socket.connected]);

  const [driving, setDriving] = useState(true);
  const goal = trip.data ? goalOf(trip.data) : null;
  const goalKey = goal ? `${goal.latitude},${goal.longitude}` : null;
  const [spot, setSpot] = useState<Spot | null>(null);
  useEffect(() => {
    if (goalKey === null) {
      setSpot(null);
      return;
    }
    const [latitude, longitude] = goalKey.split(",").map(Number) as [number, number];
    const end = { latitude, longitude };
    const step = () => {
      if (!position.current) return;
      if (driving) position.current = moveTowards(position.current, end, DEMO_METRES_PER_SECOND);
      setSpot({ ...position.current, left: metresBetween(position.current, end) });
    };
    step();
    const timer = setInterval(step, 1000);
    return () => clearInterval(timer);
  }, [goalKey, driving]);

  // Tell the driver when a trip disappears without them ending it.
  const ended = useRef(false);
  const [lastTrip, setLastTrip] = useState<number | null>(null);
  const [taken, setTaken] = useState(false);
  const current = trip.data?.id ?? null;
  useEffect(() => {
    if (trip.isPending) return;
    if (current !== null) {
      setTaken(false);
      ended.current = false;
    } else if (lastTrip !== null) setTaken(!ended.current);
    setLastTrip(current);
  }, [current, lastTrip, trip.isPending]);

  const shift = useMutation({
    mutationFn: (online: boolean) =>
      api.patch<Unit>("/ambulances/mine", { online, ...(position.current ?? FALLBACK) }),
    onSettled: refetch,
  });

  if (unit.isPending || trip.isPending) return <Loading>Loading…</Loading>;
  if (!unit.data) return <Problem error={unit.error} />;
  return (
    <>
      <Stale failed={unit.isError || trip.isError} />
      {trip.data ? (
        <TripCard
          key={trip.data.id}
          trip={trip.data}
          readAt={trip.dataUpdatedAt}
          spot={spot}
          registration={unit.data.registration}
          driving={driving}
          onDriving={setDriving}
          position={position}
          onEnded={() => {
            ended.current = true;
          }}
          onChanged={refetch}
        />
      ) : (
        <div className="grid min-h-[calc(100dvh-11rem)] grid-rows-[1fr_auto] gap-5">
          <div className="grid content-center justify-items-center gap-4 text-center">
            {taken && (
              <p
                role="status"
                className="animate-enter rounded-xl border border-warning bg-card p-4 text-left text-lg font-semibold text-warning"
              >
                That call is no longer yours. It ran out of time, was cancelled or went to another
                unit.
              </p>
            )}
            <div className="relative w-full max-w-sm">
              <AmbulanceArt moving={working} className={working ? "" : "opacity-50 grayscale"} />
              <div className="livery mx-auto w-4/5 rounded-full [--square:4px]" />
            </div>
            <h2 className="mt-2 text-5xl font-bold">
              {working ? "You are online" : "You are offline"}
            </h2>
            <p className="max-w-sm text-lg text-quiet">
              Unit <strong className="text-ink">{unit.data.registration}</strong>,{" "}
              {unit.data.equipment}.{" "}
              {working
                ? "Waiting for the next call. Keep this screen open so you stay visible."
                : "Go online to receive calls."}
            </p>
            {working && (
              <p
                className={`flex items-center gap-2 font-semibold ${socket.connected ? "text-good" : "text-warning"}`}
              >
                <LiveDot on={socket.connected} />
                <span>
                  {socket.connected ? "Live position is on." : "Connecting the live position…"}
                </span>
              </p>
            )}
            <Problem error={shift.error} />
          </div>
          <Button
            icon={Power}
            tone={working ? "plain" : "main"}
            className="min-h-18 rounded-2xl font-sign text-2xl"
            disabled={shift.isPending}
            onClick={() => {
              setTaken(false);
              shift.mutate(!working);
            }}
          >
            {working ? "Go offline" : "Go online"}
          </Button>
        </div>
      )}
    </>
  );
}

const NEXT: Partial<Record<Trip["status"], { step: Step; button: string; title: string }>> = {
  accepted: { step: "arrive", button: "I have arrived", title: "Drive to the patient" },
  at_pickup: { step: "depart", button: "Leave for hospital", title: "With the patient" },
  to_hospital: { step: "complete", button: "Patient handed over", title: "Drive to hospital" },
};

type TripCardProps = {
  trip: Trip;
  readAt: number;
  spot: Spot | null;
  registration: string;
  driving: boolean;
  onDriving: (driving: boolean) => void;
  position: { current: Place | null };
  onEnded: () => void;
  onChanged: () => void;
};

function TripCard(props: TripCardProps) {
  const { trip, readAt, spot, registration, driving, onDriving, position, onEnded, onChanged } =
    props;
  const now = useNow(250);
  const [broken, setBroken] = useState(false);
  const act = useMutation({
    mutationFn: async (action: "accept" | "reject" | "breakdown" | Step) => {
      const url = `/trips/${trip.id}`;
      if (action === "accept") return api.post(`${url}/accept`);
      if (action === "reject") await api.post(`${url}/reject`);
      else if (action === "breakdown") {
        await api.post(`${url}/breakdown`, position.current ?? FALLBACK);
      } else await api.post(`${url}/advance`, { step: action });
      const goal = goalOf(trip);
      // Pressing "arrived" early in a demo finishes the drive.
      if (goal && (action === "arrive" || action === "complete")) {
        position.current = { latitude: goal.latitude, longitude: goal.longitude };
      }
      if (["reject", "breakdown", "complete"].includes(action)) onEnded();
    },
    onSettled: onChanged,
  });
  const note = useMutation({
    mutationFn: () => api.get<{ note: string | null }>(`/incidents/${trip.incident_id}/note`),
  });

  const next = NEXT[trip.status];
  const goal = goalOf(trip);
  const left = Math.max(0, Math.ceil((trip.seconds_to_answer ?? 0) - (now - readAt) / 1000));
  const picture = useMemo(() => drawTrip(trip, registration, spot), [trip, registration, spot]);
  useEffect(() => {
    // A phone on the dashboard is felt and heard before it is read.
    if (trip.status === "offered") navigator.vibrate?.([300, 150, 300]);
  }, [trip.status]);

  return (
    <article className="grid min-h-[calc(100dvh-11rem)] animate-enter grid-rows-[1fr_auto] gap-4">
      <div className="grid content-start gap-4">
        {trip.called_back && (
          <p role="alert" className="rounded-xl bg-alarm p-4 text-lg font-semibold text-white">
            Change of plan: this patient is in mortal danger and you are close. Another unit will go
            to your last patient.
          </p>
        )}
        {next ? <h2 className="text-4xl font-bold">{next.title}</h2> : <Countdown left={left} />}
        <p className="flex items-center gap-3 text-2xl font-semibold">
          <Severity level={trip.severity} large />
          <KindIcon kind={trip.kind} className="size-7 text-quiet" /> {KIND[trip.kind]}
        </p>
        {trip.patient_aboard && trip.status !== "to_hospital" && (
          <p className="flex gap-2 text-lg font-semibold text-warning">
            <TriangleAlert aria-hidden="true" className="mt-1 size-5 shrink-0" />
            The patient is inside another ambulance that has stopped. Collect them there.
          </p>
        )}
        {goal && spot && (
          <section
            aria-label="The way there"
            className="overflow-hidden rounded-xl border border-line bg-card"
          >
            <div className="h-56">
              <LiveMap picture={picture} selected={trip.incident_id} />
            </div>
            <div className="grid gap-3 p-4">
              <p>
                <strong className="font-sign text-4xl leading-none">
                  {(spot.left / 1000).toFixed(1)} km left.
                </strong>{" "}
                <span className="block text-sm text-quiet">
                  Demo driving, in a straight line and sped up.
                </span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button icon={driving ? Pause : Play} onClick={() => onDriving(!driving)}>
                  {driving ? "Stop" : "Drive on"}
                </Button>
                <a
                  className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-edge px-2 text-center leading-tight font-semibold hover:bg-sunk"
                  href={`https://www.openstreetmap.org/directions?to=${goal.latitude}%2C${goal.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open navigation
                  <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                </a>
              </div>
            </div>
          </section>
        )}
        <dl className="grid gap-2 *:rounded-xl *:border *:border-line *:bg-card *:px-4 *:py-3">
          {trip.status !== "to_hospital" && (
            <Line name="Patient">
              {trip.travel_seconds !== null && !next && (
                <strong className="block font-sign text-3xl">
                  About {minutes(trip.travel_seconds)} away.{" "}
                </strong>
              )}
              {trip.latitude.toFixed(4)}, {trip.longitude.toFixed(4)}
            </Line>
          )}
          <Line name="Hospital" icon={<BedDouble aria-hidden="true" className="size-5" />}>
            {trip.hospital?.name ?? "No free bed yet. Still looking."}
          </Line>
        </dl>
        {next &&
          (note.data ? (
            <MedicalNote note={note.data.note} />
          ) : (
            <Button icon={FileText} disabled={note.isPending} onClick={() => note.mutate()}>
              Read medical note
            </Button>
          ))}
        {next &&
          (broken ? (
            <div className="grid animate-enter gap-2 rounded-xl border border-warning bg-card p-4">
              <p>Another ambulance will take over and you will go offline.</p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  tone="danger"
                  disabled={act.isPending}
                  onClick={() => act.mutate("breakdown")}
                >
                  I cannot go on
                </Button>
                <Button onClick={() => setBroken(false)}>Go back</Button>
              </div>
            </div>
          ) : (
            <Button
              tone="quiet"
              icon={Wrench}
              className="text-quiet"
              onClick={() => setBroken(true)}
            >
              Report a breakdown
            </Button>
          ))}
      </div>
      <div className="sticky bottom-0 -mx-4 grid gap-2 border-t border-line bg-page px-4 py-3 sm:-mx-6 sm:px-6">
        <Problem error={act.error ?? note.error} />
        {next ? (
          <Button
            tone="main"
            icon={Check}
            className="min-h-18 rounded-2xl font-sign text-2xl"
            disabled={act.isPending}
            onClick={() => act.mutate(next.step)}
          >
            {next.button}
          </Button>
        ) : (
          <div className="grid grid-cols-[1fr_2fr] gap-2">
            <Button
              className="min-h-20 rounded-2xl font-sign text-2xl"
              disabled={act.isPending || left === 0}
              onClick={() => act.mutate("reject")}
            >
              Reject
            </Button>
            <Button
              tone="main"
              className="min-h-20 rounded-2xl font-sign text-3xl"
              disabled={act.isPending || left === 0}
              onClick={() => act.mutate("accept")}
            >
              Accept
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}

function Line({ name, icon, children }: { name: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-sm text-quiet">
        {icon}
        {name}
      </dt>
      <dd className="text-lg font-semibold">{children}</dd>
    </div>
  );
}

const RADIUS = 88;
const AROUND = 2 * Math.PI * RADIUS;

/** A ring that empties, so the time left can be seen without reading. */
function Countdown({ left }: { left: number }) {
  // The first number seen is the longest wait this screen knows about.
  const [full, setFull] = useState(left);
  if (left > full) setFull(left);
  const share = full === 0 ? 0 : left / full;
  return (
    <div className="grid justify-items-center gap-1">
      <div className="relative size-52">
        <svg viewBox="0 0 200 200" aria-hidden="true" className="size-full -rotate-90">
          <circle
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            strokeWidth="14"
            className="stroke-line"
          />
          <circle
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={AROUND}
            strokeDashoffset={AROUND * (1 - share)}
            className={`transition-[stroke-dashoffset] duration-1000 ease-linear ${left <= 5 ? "stroke-alarm" : "stroke-pick"}`}
          />
        </svg>
        <h2 className="absolute inset-0 grid place-content-center text-center">
          <span role="timer" className="text-7xl leading-none font-bold">
            {left} s
          </span>{" "}
          <span className="font-sans text-base font-normal text-quiet">left to answer</span>
        </h2>
      </div>
      <p className="font-sign text-2xl font-bold">New call</p>
    </div>
  );
}

function drawTrip(trip: Trip, registration: string, spot: Spot | null): MapPicture | null {
  if (!spot) return null;
  const { latitude, longitude, hospital } = trip;
  return {
    units: [{ ...spot, id: 1, registration, seen_seconds_ago: 0, incident_id: trip.incident_id }],
    incidents: [
      {
        id: trip.incident_id,
        severity: trip.severity,
        status: trip.status === "to_hospital" ? "to_hospital" : "accepted",
        latitude,
        longitude,
        unit_id: 1,
        hospital_id: 1,
      },
    ],
    hospitals: hospital ? [{ ...hospital, id: 1 }] : [],
  };
}
