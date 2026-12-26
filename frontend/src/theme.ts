import { createContext, useContext, useEffect, useState } from "react";
import type { Role } from "./api";

export type Theme = "light" | "dark";

// A control room is dim and a dashboard should not dazzle; the other places are bright.
const DARK_FIRST: (Role | null)[] = ["dispatcher", "driver"];

const ThemeContext = createContext<Theme>("light");
export const ThemeProvider = ThemeContext.Provider;
export const useDark = () => useContext(ThemeContext) === "dark";

const keyOf = (role: Role | null) => `rapidaid-theme-${role ?? "visitor"}`;

/** Day or night colours: a good start for each role, then whatever the person chose. */
export function useTheme(role: Role | null) {
  const [chosen, setChosen] = useState<Partial<Record<string, Theme>>>({});
  const key = keyOf(role);
  const theme =
    chosen[key] ??
    (localStorage.getItem(key) as Theme | null) ??
    (DARK_FIRST.includes(role) ? "dark" : "light");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem(key, next);
    setChosen({ ...chosen, [key]: next });
  }
  return { theme, toggle };
}
