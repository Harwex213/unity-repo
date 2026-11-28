import { useEffect, useState } from "react";

// The color scheme: "auto" follows the system, "light" and "dark" are forced.
// The choice is a convenience of one viewer, so it lives in localStorage.

type TTheme = "auto" | "light" | "dark";
const STORAGE_KEY = "ostrov-wireframes-theme";
const ORDER: TTheme[] = ["auto", "light", "dark"];
const LABEL: Record<TTheme, string> = { auto: "◐ авто", light: "☀ светлая", dark: "☾ тёмная" };

const readTheme = (): TTheme => {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "auto";
  } catch {
    return "auto";
  }
};

const useTheme = () => {
  const [theme, setTheme] = useState<TTheme>(readTheme);
  useEffect(() => {
    if (theme === "auto") {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = theme;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The choice is not remembered; the page still works.
    }
  }, [theme]);
  const next = () => setTheme((current) => ORDER[(ORDER.indexOf(current) + 1) % ORDER.length] ?? "auto");
  return { theme, label: LABEL[theme], next };
};

export { useTheme };
