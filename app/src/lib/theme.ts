// Light/dark theme as NativeWind CSS variables. tailwind.config.js maps every colour to
// rgb(var(--c-...)), and the root layout sets these variables on its top View.
import { useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import { vars } from "nativewind";

export type ThemePreference = "system" | "light" | "dark";

const LIGHT: Record<string, string> = {
  bg: "255 255 255",
  surface: "239 246 245",
  border: "220 234 231",
  "border-input": "134 134 134",
  text: "33 33 33",
  muted: "105 105 105",
  accent: "0 135 58",
  "accent-muted": "62 140 126",
  "accent-highlight": "122 138 26",
  "on-accent": "255 255 255",
  danger: "198 47 47",
  warning: "168 91 0",
  success: "31 122 77",
};

const DARK: Record<string, string> = {
  bg: "18 22 21",
  surface: "30 38 36",
  border: "52 64 61",
  "border-input": "140 150 147",
  text: "236 240 239",
  muted: "165 175 172",
  accent: "28 150 80",
  "accent-muted": "110 190 175",
  "accent-highlight": "160 178 60",
  "on-accent": "255 255 255",
  danger: "236 100 100",
  warning: "230 150 60",
  success: "90 190 140",
};

export function themeVars(scheme: "light" | "dark") {
  const src = scheme === "dark" ? DARK : LIGHT;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(src)) out[`--c-${k}`] = v;
  return vars(out);
}

export function backgroundFor(scheme: "light" | "dark") {
  const [r, g, b] = (scheme === "dark" ? DARK : LIGHT).bg.split(" ");
  return `rgb(${r}, ${g}, ${b})`;
}

// Tiny store, so the settings screen can change the theme live.
let preference: ThemePreference = "system";
const listeners = new Set<(p: ThemePreference) => void>();

export function setThemePreference(p: ThemePreference) {
  preference = p;
  listeners.forEach((l) => l(p));
}

export function useResolvedScheme(): "light" | "dark" {
  const system = useColorScheme();
  const [pref, setPref] = useState<ThemePreference>(preference);
  useEffect(() => {
    listeners.add(setPref);
    setPref(preference);
    return () => {
      listeners.delete(setPref);
    };
  }, []);
  return pref === "system" ? (system === "dark" ? "dark" : "light") : pref;
}
