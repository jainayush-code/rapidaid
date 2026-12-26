import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Moon, Sun } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Logo } from "./Art";
import { api, type Role, refresh, signOut, type User, whenSignedOut } from "./api";
import { Admin } from "./pages/Admin";
import { Caller } from "./pages/Caller";
import { ControlRoom, SECTIONS, type Section } from "./pages/ControlRoom";
import { Driver } from "./pages/Driver";
import { Hospital } from "./pages/Hospital";
import { SignIn } from "./pages/SignIn";
import { ThemeProvider, useTheme } from "./theme";
import { Button, Loading, Problem, Tabs } from "./ui";
import { ROLES } from "./words";

type Session = "loading" | "signed out" | User;

const WIDTH: Record<Role, string> = {
  caller: "max-w-6xl",
  driver: "max-w-xl",
  hospital: "max-w-6xl",
  dispatcher: "max-w-none",
  admin: "max-w-7xl",
};

function Home({ user, section }: { user: User; section: Section }) {
  switch (user.role) {
    case "caller":
      return <Caller />;
    case "driver":
      return <Driver />;
    case "hospital":
      return user.hospital_id === null ? null : <Hospital id={user.hospital_id} />;
    case "dispatcher":
      return <ControlRoom section={section} />;
    case "admin":
      return <Admin />;
  }
}

export function App() {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session>("loading");
  const [section, setSection] = useState<Section>("live");
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => setSession(await api.get<User>("/auth/me")), []);
  const leave = useCallback(() => {
    // The next person on this computer must not see this person's data.
    queryClient.clear();
    setSession("signed out");
    setSection("live");
  }, [queryClient]);
  const start = useCallback(async () => {
    setError(null);
    try {
      if (await refresh()) await load();
      else setSession("signed out");
    } catch (problem) {
      setError(problem as Error);
    }
  }, [load]);

  useEffect(() => {
    whenSignedOut(leave);
    start();
  }, [leave, start]);

  const user = typeof session === "object" ? session : null;
  const { theme, toggle } = useTheme(user?.role ?? null);
  // The live city fills the window like an instrument; every other page scrolls.
  const fills = user?.role === "dispatcher" && section === "live";
  const other = theme === "dark" ? "day" : "night";
  return (
    <ThemeProvider value={theme}>
      <div className={`flex min-h-dvh flex-col ${fills ? "lg:h-dvh" : ""}`}>
        <p className="bg-[#10211f] px-4 py-1.5 text-center text-sm text-white">
          Simulation only. In a real emergency, phone your local emergency number.
        </p>
        <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line bg-card px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo />
            <h1 className="text-2xl font-bold">RapidAid</h1>
          </div>
          {user?.role === "dispatcher" && (
            <div className="order-last w-full min-w-0 md:order-none md:w-auto">
              <Tabs
                label="Control room sections"
                tabs={SECTIONS}
                value={section}
                onChange={setSection}
              />
            </div>
          )}
          <div className="ml-auto flex min-w-0 items-center gap-1">
            {user && (
              <p className="mr-2 hidden min-w-0 text-right leading-tight sm:block">
                <span className="block font-semibold">{ROLES[user.role]}</span>
                <span className="block truncate text-sm text-quiet">{user.email}</span>
              </p>
            )}
            <Button
              tone="quiet"
              className="px-3"
              icon={theme === "dark" ? Sun : Moon}
              aria-label={`Use ${other} colours`}
              title={`Use ${other} colours`}
              onClick={toggle}
            />
            {user && (
              <Button
                tone="quiet"
                className="px-3"
                icon={LogOut}
                onClick={() => signOut().then(leave, setError)}
              >
                Sign out
              </Button>
            )}
          </div>
        </header>
        {session === "signed out" ? (
          <SignIn onDone={load} />
        ) : (
          <main
            className={`mx-auto grid w-full content-start gap-5 ${user ? WIDTH[user.role] : "max-w-xl"} ${fills ? "p-3 lg:min-h-0 lg:flex-1 lg:content-stretch" : "px-4 py-6 sm:px-6"}`}
          >
            <Problem error={error} />
            {error && session === "loading" && <Button onClick={start}>Try again</Button>}
            {session === "loading" && !error && <Loading>Loading…</Loading>}
            {user && <Home user={user} section={section} />}
          </main>
        )}
      </div>
    </ThemeProvider>
  );
}
