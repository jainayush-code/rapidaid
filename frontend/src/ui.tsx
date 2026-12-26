import {
  Bandage,
  BedDouble,
  CarFront,
  CircleAlert,
  HeartPulse,
  type LucideIcon,
  Thermometer,
  WifiOff,
} from "lucide-react";
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  useId,
  useState,
} from "react";
import { AmbulanceArt } from "./Art";
import type { Sos } from "./api";

const TONES = {
  main: "bg-action text-on-action enabled:hover:brightness-110",
  danger: "bg-alarm text-white enabled:hover:brightness-110",
  plain: "border border-edge bg-card text-ink enabled:hover:bg-sunk",
  quiet: "text-ink enabled:hover:bg-sunk",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: keyof typeof TONES;
  icon?: LucideIcon;
};

export function Button({
  tone = "plain",
  icon: Icon,
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold transition enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 ${TONES[tone]} ${className}`}
      {...rest}
    >
      {Icon && <Icon aria-hidden="true" className="size-[1.15em] shrink-0" />}
      {children}
    </button>
  );
}

const CONTROL = "min-h-12 w-full rounded-lg border border-edge bg-card px-3 text-ink";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string };

export function Field({ label, hint, className = "", ...rest }: FieldProps) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`${CONTROL} ${className}`}
        {...rest}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-quiet">
          {hint}
        </p>
      )}
    </div>
  );
}

type SelectProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Record<string, string>;
};

export function Select({ label, value, onChange, options }: SelectProps) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <select
        id={id}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={CONTROL}
      >
        <option value="" disabled>
          Choose one
        </option>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

type CardProps = { title?: string; side?: ReactNode; className?: string; children: ReactNode };

export function Card({ title, side, className = "", children }: CardProps) {
  return (
    <section
      className={`grid min-w-0 animate-enter content-start gap-4 rounded-xl border border-line bg-card p-5 ${className}`}
    >
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{title}</h2>
          {side}
        </div>
      )}
      {children}
    </section>
  );
}

type TabsProps<T extends string> = {
  label: string;
  tabs: Record<T, string>;
  value: T;
  onChange: (tab: T) => void;
};

/** A row of sections, one of them open. */
export function Tabs<T extends string>({ label, tabs, value, onChange }: TabsProps<T>) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto rounded-xl bg-sunk p-1">
      {(Object.entries(tabs) as [T, string][]).map(([name, text]) => (
        <button
          key={name}
          type="button"
          aria-current={value === name ? "page" : undefined}
          onClick={() => onChange(name)}
          className={`min-h-10 shrink-0 rounded-lg px-4 font-semibold transition ${value === name ? "bg-card text-ink shadow-sm ring-1 ring-line" : "text-quiet hover:text-ink"}`}
        >
          {text}
        </button>
      ))}
    </nav>
  );
}

export function Problem({ error }: { error: Error | null }) {
  if (!error) return null;
  // Fetch throws a TypeError when the network is down; its own text means little to people.
  const text =
    error instanceof TypeError ? "No connection. Check it and try again." : error.message;
  return (
    <p role="alert" className="flex items-start gap-2 font-semibold text-critical">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      {text}
    </p>
  );
}

/** Shown above old data when updates stop, so nobody mistakes it for live. */
export function Stale({ failed }: { failed: boolean }) {
  if (!failed) return null;
  return (
    <p
      role="status"
      className="flex items-center gap-2 rounded-lg border border-warning bg-card px-3 py-2 font-semibold text-warning"
    >
      <WifiOff aria-hidden="true" className="size-5 shrink-0" />
      Connection lost. This may be out of date. Reconnecting…
    </p>
  );
}

const LEVEL: Record<number, string> = {
  1: "bg-alarm text-white",
  2: "bg-serious text-on-pick",
  3: "border border-edge bg-sunk text-ink",
  4: "border border-line text-quiet",
};

export function Severity({ level, large = false }: { level: number; large?: boolean }) {
  const size = large ? "min-w-12 px-2.5 py-1 text-2xl" : "min-w-8 px-1.5 py-0.5 text-sm";
  return (
    <span
      className={`inline-block rounded-md text-center font-sign font-bold ${size} ${LEVEL[level] ?? LEVEL[4]}`}
    >
      P{level}
    </span>
  );
}

const KIND_ICON: Record<Sos["kind"], LucideIcon> = {
  accident: CarFront,
  chest_pain: HeartPulse,
  injury: Bandage,
  illness: Thermometer,
  transfer: BedDouble,
};

export function KindIcon({
  kind,
  className = "size-5",
}: {
  kind: Sos["kind"];
  className?: string;
}) {
  const Icon = KIND_ICON[kind];
  return <Icon aria-hidden="true" className={`shrink-0 ${className}`} />;
}

export function LiveDot({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-2.5 shrink-0 rounded-full ${on ? "animate-breathe bg-good" : "bg-warning"}`}
    />
  );
}

export function Loading({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex animate-enter items-center gap-3 py-8 text-quiet">
      <LiveDot on />
      {children}
    </p>
  );
}

export const STAGES = ["Requested", "On the way", "With patient", "To hospital", "Done"];
const STAGE_OF: Record<string, number> = {
  requested: 0,
  offered: 0,
  accepted: 1,
  at_pickup: 2,
  to_hospital: 3,
  completed: 4,
};

/** How far a case has come. The words beside it say the same, so this is only a picture. */
export function Journey({ status, art = false }: { status: string; art?: boolean }) {
  const stage = STAGE_OF[status];
  if (stage === undefined) return null;
  const share = (stage / (STAGES.length - 1)) * 100;
  return (
    <div aria-hidden="true" className={art ? "pt-12" : ""}>
      <div className="relative mx-2 h-1.5 rounded-full bg-line">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-good transition-[width] duration-1000"
          style={{ width: `${share}%` }}
        />
        {STAGES.map((name, n) => (
          <span
            key={name}
            className={`absolute top-1/2 size-3.5 -translate-1/2 rounded-full border-[3px] border-card transition-colors duration-700 ${n <= stage ? "bg-good" : "bg-edge"}`}
            style={{ left: `${(n / (STAGES.length - 1)) * 100}%` }}
          />
        ))}
        {art && (
          <div
            className="absolute bottom-2 w-20 transition-[left,transform] duration-1000"
            style={{ left: `${share}%`, transform: `translateX(-${share}%)` }}
          >
            <AmbulanceArt moving={["accepted", "to_hospital"].includes(status)} />
          </div>
        )}
      </div>
      <div className="mt-2.5 flex justify-between text-xs text-quiet">
        {STAGES.map((name, n) => (
          <span
            key={name}
            className={`w-0 flex-1 text-center first:text-left last:text-right ${n === stage ? "font-bold text-ink" : ""}`}
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}

/** A medical note stays closed until someone asks for it, because opening one is recorded. */
export function MedicalNote({ note }: { note: string | null }) {
  return (
    <p className="animate-enter rounded-lg border-l-4 border-trip bg-sunk p-3">
      {note ?? "No medical note."}
    </p>
  );
}

/** Text that narrows a list as someone types. */
export function useFilter(label: string) {
  const [text, setText] = useState("");
  const field = (
    <input
      type="search"
      aria-label={label}
      placeholder={label}
      value={text}
      onChange={(event) => setText(event.target.value)}
      className={`${CONTROL} min-h-11 sm:w-64`}
    />
  );
  return { text: text.trim().toLowerCase(), field };
}

/** Room for a table wider than a phone. It can be scrolled with the keyboard too. */
export function Wide({ label, children }: { label: string; children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: scrolling must work from the keyboard
    <section aria-label={label} tabIndex={0} className="-mx-5 overflow-x-auto px-5">
      {children}
    </section>
  );
}
