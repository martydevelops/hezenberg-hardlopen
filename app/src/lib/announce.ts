// Spoken progress announcements during a block and per kilometre. Pure functions so the
// wording and the trigger moments can be checked without a device.
import type { StepKind } from "../data/plan";

export function blockAnnouncement(kind: StepKind, stepSeconds: number, secondsInto: number): string | null {
  const remaining = stepSeconds - secondsInto;
  if (stepSeconds >= 180 && remaining === 60) {
    return kind === "run" ? "Nog één minuut hardlopen" : "Nog één minuut wandelen";
  }
  if (stepSeconds >= 360 && secondsInto === Math.floor(stepSeconds / 2)) {
    return "De helft van dit blok is gehad";
  }
  return null;
}

export function kmAnnouncement(km: number, paceSecPerKm: number | null): string {
  const label = km === 1 ? "Eén kilometer" : `${km} kilometer`;
  if (paceSecPerKm == null || !isFinite(paceSecPerKm) || paceSecPerKm <= 0) return label;
  const m = Math.floor(paceSecPerKm / 60);
  const s = Math.round(paceSecPerKm % 60);
  return `${label}. Tempo ${m} minuten ${s} seconden per kilometer`;
}
