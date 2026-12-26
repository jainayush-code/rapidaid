import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ambulance, FileText, Minus, Plus } from "lucide-react";
import { useId, useState } from "react";
import { api, type BedType, type IncomingPatient } from "../api";
import { Updates } from "../Updates";
import {
  Button,
  Card,
  Journey,
  KindIcon,
  Loading,
  MedicalNote,
  Problem,
  Severity,
  Stale,
} from "../ui";
import { BED, KIND, STATUS } from "../words";

export function Hospital({ id }: { id: number }) {
  const incoming = useQuery({
    queryKey: ["incoming"],
    queryFn: () => api.get<IncomingPatient[]>(`/hospitals/${id}/incoming`),
    refetchInterval: 3000,
  });
  const beds = useQuery({
    queryKey: ["beds"],
    queryFn: () => api.get<Partial<Record<BedType, number>>>(`/hospitals/${id}/beds`),
    refetchInterval: 3000,
  });

  const coming = incoming.data?.length ?? 0;
  return (
    <>
      <Stale failed={incoming.isError || beds.isError} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card
          title="Patients on the way"
          side={
            incoming.data && (
              <span className="font-sign text-3xl leading-none font-bold text-good">{coming}</span>
            )
          }
        >
          {incoming.isPending && <Loading>Loading…</Loading>}
          {incoming.data?.length === 0 && (
            <div className="grid justify-items-center gap-2 py-10 text-center text-quiet">
              <Ambulance aria-hidden="true" className="size-12" />
              <p className="text-lg">No one is on the way.</p>
              <p>New patients appear here by themselves.</p>
            </div>
          )}
          <ul className="grid gap-3">
            {incoming.data?.map((patient) => (
              <Patient key={patient.incident_id} patient={patient} />
            ))}
          </ul>
        </Card>
        <div className="grid gap-5">
          <Card title="Free beds">
            <ul className="grid gap-4">
              {beds.data &&
                (Object.keys(BED) as BedType[]).map((type) => (
                  <BedCount key={type} hospital={id} type={type} free={beds.data[type] ?? 0} />
                ))}
            </ul>
            <p className="text-sm text-quiet">
              Beds already held for a patient are not counted here.
            </p>
          </Card>
          <Updates />
        </div>
      </div>
    </>
  );
}

function Patient({ patient }: { patient: IncomingPatient }) {
  const note = useMutation({
    mutationFn: () => api.get<{ note: string | null }>(`/incidents/${patient.incident_id}/note`),
  });
  return (
    <li
      className={`grid animate-enter gap-4 rounded-xl border-2 p-4 ${patient.severity === 1 ? "border-alarm" : "border-line"}`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Severity level={patient.severity} large />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-sign text-2xl leading-tight font-bold">
            <KindIcon kind={patient.kind} className="size-6 text-quiet" />
            {KIND[patient.kind]}
          </p>
          <p className="text-quiet">
            <strong className="text-ink">{BED[patient.bed_type]} bed held.</strong>{" "}
            {STATUS[patient.status]}. Case #{patient.incident_id}
          </p>
        </div>
        {!note.data && (
          <Button icon={FileText} disabled={note.isPending} onClick={() => note.mutate()}>
            Read medical note
          </Button>
        )}
      </div>
      {note.data && <MedicalNote note={note.data.note} />}
      <Journey status={patient.status} />
      <Problem error={note.error} />
    </li>
  );
}

function BedCount({ hospital, type, free }: { hospital: number; type: BedType; free: number }) {
  const queryClient = useQueryClient();
  const field = useId();
  // Empty until someone types, so live updates keep showing the real number.
  const [typed, setTyped] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (available: number) =>
      api.put(`/hospitals/${hospital}/beds/${type}`, { available }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["beds"] });
      setTyped(null);
    },
  });
  const shown = typed ?? free;
  const step = (by: number) => setTyped(String(Math.max(0, Number(shown) + by)));
  return (
    <li>
      <form
        className="grid gap-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate(Number(typed));
        }}
      >
        <label htmlFor={field} className="font-semibold">
          {BED[type]}
        </label>
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] gap-2">
          <Button
            icon={Minus}
            className="px-3"
            aria-label="One bed fewer"
            aria-describedby={field}
            disabled={Number(shown) <= 0}
            onClick={() => step(-1)}
          />
          <input
            id={field}
            type="number"
            min={0}
            max={10000}
            step={1}
            required
            value={shown}
            onChange={(event) => setTyped(event.target.value)}
            className="min-h-12 w-full appearance-none rounded-lg border border-edge bg-card text-center font-sign text-2xl font-bold [appearance:textfield]"
          />
          <Button
            icon={Plus}
            className="px-3"
            aria-label="One bed more"
            aria-describedby={field}
            onClick={() => step(1)}
          />
          <Button
            type="submit"
            tone={typed === null ? "plain" : "main"}
            disabled={typed === null || save.isPending}
          >
            Save
          </Button>
        </div>
      </form>
      <Problem error={save.error} />
    </li>
  );
}
