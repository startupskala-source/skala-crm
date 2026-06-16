"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type ThemeColor = "indigo" | "blue" | "emerald" | "violet" | "rose" | "amber";

interface ThemeCustomContextType {
  themeColor: ThemeColor;
  setThemeColor: (color: ThemeColor) => void;
  compactMode: boolean;
  setCompactMode: (compact: boolean) => void;
}

const ThemeCustomContext = createContext<ThemeCustomContextType>({
  themeColor: "indigo",
  setThemeColor: () => {},
  compactMode: false,
  setCompactMode: () => {},
});

const colorMap: Record<ThemeColor, { primary: string; ring: string }> = {
  indigo: { primary: "238.7 83.5% 53.3%", ring: "238.7 83.5% 53.3%" },
  blue: { primary: "221.2 83.2% 53.3%", ring: "221.2 83.2% 53.3%" },
  emerald: { primary: "160 60% 45%", ring: "160 60% 45%" },
  violet: { primary: "270 70% 55%", ring: "270 70% 55%" },
  rose: { primary: "340 75% 55%", ring: "340 75% 55%" },
  amber: { primary: "40 80% 55%", ring: "40 80% 55%" },
};

export function ThemeCustomProvider({ children }: { children: ReactNode }) {
  const [themeColor, setThemeColor] = useState<ThemeColor>("indigo");
  const [compactMode, setCompactMode] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("skala-theme-color") as ThemeColor | null;
    if (saved && colorMap[saved]) setThemeColor(saved);

    const savedCompact = localStorage.getItem("skala-compact-mode");
    if (savedCompact === "true") setCompactMode(true);
  }, []);

  useEffect(() => {
    const colors = colorMap[themeColor];
    document.documentElement.style.setProperty("--primary", colors.primary);
    document.documentElement.style.setProperty("--ring", colors.ring);
    localStorage.setItem("skala-theme-color", themeColor);
  }, [themeColor]);

  useEffect(() => {
    localStorage.setItem("skala-compact-mode", String(compactMode));
    if (compactMode) {
      document.documentElement.classList.add("compact");
    } else {
      document.documentElement.classList.remove("compact");
    }
  }, [compactMode]);

  return (
    <ThemeCustomContext.Provider value={{ themeColor, setThemeColor, compactMode, setCompactMode }}>
      {children}
    </ThemeCustomContext.Provider>
  );
}

export const useThemeCustom = () => useContext(ThemeCustomContext);

export const themeColorOptions: { value: ThemeColor; label: string; class: string }[] = [
  { value: "indigo", label: "Índigo", class: "bg-indigo-500" },
  { value: "blue", label: "Azul", class: "bg-blue-500" },
  { value: "emerald", label: "Esmeralda", class: "bg-emerald-500" },
  { value: "violet", label: "Violeta", class: "bg-violet-500" },
  { value: "rose", label: "Rosa", class: "bg-rose-500" },
  { value: "amber", label: "Âmbar", class: "bg-amber-500" },
];
