import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Ambulance,
  ChevronRight,
  Hospital,
  type LucideIcon,
  Map as MapIcon,
  Phone,
} from "lucide-react";
import { useState } from "react";
import { NightDrive } from "../Art";
import { demoPassword, signIn, signUp } from "../api";
import { Button, Card, Field, Problem } from "../ui";

const VISITORS: Record<string, { label: string; detail: string; icon: LucideIcon }> = {
  dispatcher: {
    label: "See the control room",
    detail: "Watch every case and unit on a live map",
    icon: MapIcon,
  },
  caller: {
    label: "Ask for an ambulance",
    detail: "Send an SOS and follow the ambulance",
    icon: Phone,
  },
  driver20: {
    label: "Drive an ambulance",
    detail: "Go online, take a call, reach the patient",
    icon: Ambulance,
  },
  hospital: {
    label: "Receive patients",
    detail: "See who is coming and keep beds up to date",
    icon: Hospital,
  },
};

function TryIt({ onDone }: { onDone: () => Promise<void> }) {
  const demo = useQuery({ queryKey: ["demo"], queryFn: demoPassword, retry: false });
  const password = demo.data;
  const enter = useMutation({
    mutationFn: async (name: string) => {
      await signIn(`${name}@example.com`, password ?? "");
      await onDone();
    },
  });
  if (!password) return null;
  return (
    <Card title="Try the demo">
      <ul className="grid gap-2">
        {Object.entries(VISITORS).map(([name, { label, detail, icon: Icon }]) => (
          <li key={name}>
            <button
              type="button"
              aria-labelledby={`visit-${name}`}
              aria-describedby={`visit-${name}-detail`}
              disabled={enter.isPending}
              onClick={() => enter.mutate(name)}
              className="group flex w-full items-center gap-4 rounded-lg border border-edge bg-card p-3 text-left transition enabled:hover:border-action enabled:hover:bg-sunk disabled:opacity-55"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-livery text-pick">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span id={`visit-${name}`} className="block font-sign text-lg font-bold">
                  {label}
                </span>
                <span id={`visit-${name}-detail`} className="block text-sm text-quiet">
                  {detail}
                </span>
              </span>
              <ChevronRight
                aria-hidden="true"
                className="size-5 shrink-0 text-quiet transition group-hover:translate-x-1"
              />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-quiet">
        An invented city with moving ambulances. Other visitors use the same accounts, so please do
        not type anything private.
      </p>
      <Problem error={enter.error} />
    </Card>
  );
}

const MEASURED = [
  ["3,001 of 3,001", "callers were offered an ambulance"],
  ["494 ms", "until the first offer, for 95% of them"],
  ["0", "double bookings"],
];

function Welcome() {
  return (
    <section className="flex flex-col bg-[#0a1a20] text-white lg:sticky lg:top-0 lg:min-h-[calc(100dvh-6rem)]">
      <div className="grid gap-4 px-6 pt-8 lg:px-12 lg:pt-14">
        <h2 className="max-w-xl text-4xl leading-[1.05] font-bold lg:text-6xl">
          The right ambulance, not just the nearest
        </h2>
        <p className="max-w-lg text-lg text-white/85">
          RapidAid weighs how serious the case is, the road time, the equipment on board and who
          would be left uncovered.
        </p>
      </div>
      <NightDrive className="h-52 lg:h-auto lg:min-h-64 lg:flex-1" />
      <div className="livery" />
      <div className="hidden gap-4 px-6 py-6 sm:grid lg:px-12">
        <p className="text-sm text-white/85">Measured in a load test of a simulated city</p>
        <dl className="grid grid-cols-3 gap-6">
          {MEASURED.map(([figure, meaning]) => (
            <div key={meaning} className="flex flex-col-reverse justify-end">
              <dt className="text-sm text-white/85">{meaning}</dt>
              <dd className="font-sign text-2xl font-bold text-pick lg:text-3xl">{figure}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function SignIn({ onDone }: { onDone: () => Promise<void> }) {
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const enter = useMutation({
    mutationFn: async () => {
      if (creating) await signUp(email, password);
      await signIn(email, password);
      await onDone();
    },
  });

  return (
    <main className="grid flex-1 lg:grid-cols-[1.15fr_1fr]">
      <Welcome />
      <div className="mx-auto grid w-full max-w-xl content-center gap-5 px-4 py-8 sm:px-6">
        <TryIt onDone={onDone} />
        <Card title={creating ? "Create an account" : "Sign in"}>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              enter.mutate();
            }}
          >
            <Field
              label="Email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <Field
              label="Password"
              type="password"
              autoComplete={creating ? "new-password" : "current-password"}
              required
              minLength={creating ? 12 : undefined}
              hint={creating ? "At least 12 characters" : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <Problem error={enter.error} />
            <Button type="submit" tone="main" disabled={enter.isPending}>
              {creating ? "Create account" : "Sign in"}
            </Button>
          </form>
          <Button
            tone="quiet"
            onClick={() => {
              enter.reset();
              setCreating(!creating);
            }}
          >
            {creating ? "I already have an account" : "Create a caller account"}
          </Button>
        </Card>
      </div>
    </main>
  );
}
