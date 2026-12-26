import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ambulance,
  ChartLine,
  Hospital as HospitalIcon,
  type LucideIcon,
  Plus,
  ScrollText,
  Timer,
  Users as UsersIcon,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { type AuditEntry, api, type Hospital, type Unit, type User } from "../api";
import { ResponseReport } from "../ResponseReport";
import { SystemStatus } from "../SystemStatus";
import { Button, Card, Field, Loading, Problem, Select, useFilter, Wide } from "../ui";
import { ROLES, time } from "../words";
import { Comparison } from "./Comparison";

type ListName = "users" | "hospitals" | "ambulances" | "audit-log";
type Tab = ListName | "response-times" | "strategies";
const TABS: [Tab, string, LucideIcon][] = [
  ["users", "Users", UsersIcon],
  ["hospitals", "Hospitals", HospitalIcon],
  ["ambulances", "Ambulances", Ambulance],
  ["audit-log", "Audit log", ScrollText],
  ["response-times", "Response times", Timer],
  ["strategies", "Strategies", ChartLine],
];

export function Admin() {
  const [tab, setTab] = useState<Tab>("users");
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <nav
        aria-label="Admin sections"
        className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:sticky lg:top-5 lg:mx-0 lg:grid lg:px-0"
      >
        {TABS.map(([name, label, Icon]) => (
          <button
            key={name}
            type="button"
            aria-current={tab === name ? "page" : undefined}
            onClick={() => setTab(name)}
            className={`flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-4 font-semibold transition ${tab === name ? "bg-livery text-white" : "text-quiet hover:bg-sunk hover:text-ink"}`}
          >
            <Icon aria-hidden="true" className="size-5" />
            {label}
          </button>
        ))}
        <div className="mt-6 hidden border-t border-line pt-5 lg:block">
          <SystemStatus />
        </div>
      </nav>
      <div className="grid min-w-0 gap-5">
        {tab === "users" && <Users />}
        {tab === "hospitals" && <Hospitals />}
        {tab === "ambulances" && <Ambulances />}
        {tab === "audit-log" && <AuditLog />}
        {tab === "response-times" && <ResponseReport />}
        {tab === "strategies" && <Comparison />}
        <Card title="System status" className="lg:hidden">
          <SystemStatus />
        </Card>
      </div>
    </div>
  );
}

/** The list, with the form to add to it beside it on a wide screen. */
function Beside({ children }: { children: ReactNode }) {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">{children}</div>
  );
}

function useList<T>(name: ListName) {
  return useQuery({ queryKey: ["admin", name], queryFn: () => api.get<T[]>(`/admin/${name}`) });
}

type ListProps = {
  title: string;
  about?: string;
  columns: string[];
  rows: ReactNode[][] | undefined;
  error: Error | null;
};

function List({ title, about, columns, rows, error }: ListProps) {
  const filter = useFilter("Filter this list");
  const found = rows?.filter((row) => row.join(" ").toLowerCase().includes(filter.text));
  return (
    <Card title={title} side={rows && rows.length > 0 && filter.field}>
      {about && <p className="text-quiet">{about}</p>}
      {error && <Problem error={error} />}
      {!rows && !error && <Loading>Loading…</Loading>}
      {rows?.length === 0 && <p className="text-quiet">Nothing here yet.</p>}
      {rows && rows.length > 0 && found?.length === 0 && (
        <p className="text-quiet">Nothing matches “{filter.text}”.</p>
      )}
      {found && found.length > 0 && (
        <Wide label={title}>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-line">
                {columns.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="py-2 pr-4 text-sm font-semibold text-quiet"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {found.map((row) => (
                <tr key={String(row[0])} className="border-b border-line hover:bg-sunk">
                  {row.map((cell, index) => (
                    <td
                      key={columns[index]}
                      className={`max-w-80 truncate py-2.5 pr-4 ${index === 0 ? "font-semibold" : ""}`}
                      title={typeof cell === "string" ? cell : undefined}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Wide>
      )}
    </Card>
  );
}

type FormProps = { name: ListName; title: string; body: () => unknown; children: ReactNode };

function AddForm({ name, title, body, children }: FormProps) {
  const queryClient = useQueryClient();
  const add = useMutation({
    mutationFn: () => api.post(`/admin/${name}`, body()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
  return (
    <Card title={title}>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          add.mutate();
        }}
      >
        {children}
        <Problem error={add.error} />
        {add.isSuccess && (
          <p role="status" className="animate-enter font-semibold text-good">
            Added.
          </p>
        )}
        <Button type="submit" tone="main" icon={Plus} disabled={add.isPending}>
          Add
        </Button>
      </form>
    </Card>
  );
}

function Users() {
  const users = useList<User>("users");
  const hospitals = useList<Hospital>("hospitals");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [hospital, setHospital] = useState("");
  const names = Object.fromEntries((hospitals.data ?? []).map((h) => [h.id, h.name]));
  return (
    <Beside>
      <List
        title="Users"
        columns={["ID", "Email", "Role", "Hospital"]}
        rows={users.data?.map((u) => [
          u.id,
          u.email,
          ROLES[u.role],
          u.hospital_id ? names[u.hospital_id] : "",
        ])}
        error={users.error}
      />
      <AddForm
        name="users"
        title="Add a user"
        body={() => ({
          email,
          password,
          role,
          hospital_id: role === "hospital" ? Number(hospital) : null,
        })}
      >
        <Field
          label="Email"
          type="email"
          required
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label="Password"
          type="password"
          required
          minLength={12}
          hint="At least 12 characters"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Select label="Role" value={role} onChange={setRole} options={ROLES} />
        {role === "hospital" && (
          <Select label="Hospital" value={hospital} onChange={setHospital} options={names} />
        )}
      </AddForm>
    </Beside>
  );
}

function Hospitals() {
  const hospitals = useList<Hospital>("hospitals");
  const [name, setName] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [specialties, setSpecialties] = useState("");
  return (
    <Beside>
      <List
        title="Hospitals"
        columns={["ID", "Name", "Specialties"]}
        rows={hospitals.data?.map((h) => [h.id, h.name, h.specialties?.join(", ") || "None"])}
        error={hospitals.error}
      />
      <AddForm
        name="hospitals"
        title="Add a hospital"
        body={() => ({
          name,
          latitude: Number(latitude),
          longitude: Number(longitude),
          specialties: specialties
            .split(",")
            .map((word) => word.trim().toLowerCase())
            .filter(Boolean),
        })}
      >
        <Field label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
        <Field
          label="Latitude"
          type="number"
          step="any"
          min={-90}
          max={90}
          required
          value={latitude}
          onChange={(event) => setLatitude(event.target.value)}
        />
        <Field
          label="Longitude"
          type="number"
          step="any"
          min={-180}
          max={180}
          required
          value={longitude}
          onChange={(event) => setLongitude(event.target.value)}
        />
        <Field
          label="Specialties"
          hint="Separated by commas. Dispatch uses: cardiac, trauma"
          value={specialties}
          onChange={(event) => setSpecialties(event.target.value)}
        />
      </AddForm>
    </Beside>
  );
}

const EQUIPMENT = { basic: "Basic", advanced: "Advanced" };

function Ambulances() {
  const units = useList<Unit>("ambulances");
  const users = useList<User>("users");
  const [registration, setRegistration] = useState("");
  const [equipment, setEquipment] = useState("");
  const [driver, setDriver] = useState("");
  const drivers = (users.data ?? []).filter((user) => user.role === "driver");
  const emails = Object.fromEntries(drivers.map((user) => [user.id, user.email]));
  const taken = new Set(units.data?.map((unit) => unit.driver_id));
  const free = drivers.filter((user) => !taken.has(user.id));
  return (
    <Beside>
      <List
        title="Ambulances"
        columns={["Unit", "Equipment", "Status", "Driver"]}
        rows={units.data?.map((unit) => [
          unit.registration,
          EQUIPMENT[unit.equipment],
          unit.status,
          unit.driver_id ? emails[unit.driver_id] : "None",
        ])}
        error={units.error}
      />
      <AddForm
        name="ambulances"
        title="Add an ambulance"
        body={() => ({ registration, equipment, driver_id: Number(driver) })}
      >
        <Field
          label="Registration"
          required
          maxLength={20}
          value={registration}
          onChange={(event) => setRegistration(event.target.value)}
        />
        <Select label="Equipment" value={equipment} onChange={setEquipment} options={EQUIPMENT} />
        <Select
          label="Driver (only drivers without a unit are listed)"
          value={driver}
          onChange={setDriver}
          options={Object.fromEntries(free.map((user) => [user.id, user.email]))}
        />
      </AddForm>
    </Beside>
  );
}

function AuditLog() {
  const entries = useList<AuditEntry>("audit-log");
  return (
    <List
      title="Audit log"
      about="The latest 50 entries. They cannot be edited or deleted."
      columns={["ID", "Time", "By user", "Action", "Target"]}
      rows={entries.data?.map((entry) => [
        entry.id,
        time(entry.at),
        entry.actor_id,
        entry.action,
        entry.target,
      ])}
      error={entries.error}
    />
  );
}
