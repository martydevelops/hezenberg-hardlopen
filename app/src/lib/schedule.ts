// Helpers for the flexible schedule: which training is next, how long ago the
// last real run was, and which weekdays count as training days.
import { trainings, type Training } from "../data/plan";

export interface SessionLike {
  trainingRef: string | null;
  startedAt: string;
  endedAt: string | null;
  completed?: boolean;
}

/** First training that is neither done nor skipped; null when the whole schedule is through. */
export function nextTraining(done: Set<string>, skipped: Set<string>): Training | null {
  return trainings.find((t) => !done.has(t.id) && !skipped.has(t.id)) ?? null;
}

export function doneSet(sessions: SessionLike[]): Set<string> {
  const s = new Set<string>();
  // only fully finished trainings count; one that was stopped early stays open
  for (const x of sessions) if (x.endedAt && x.trainingRef && x.completed !== false) s.add(x.trainingRef);
  return s;
}

/** Days since the last finished session of any kind; null when there has never been one. */
export function daysSinceLastRun(sessions: SessionLike[], now = new Date()): number | null {
  let last = 0;
  for (const x of sessions) {
    if (!x.endedAt) continue;
    const t = new Date(x.endedAt).getTime();
    if (t > last) last = t;
  }
  if (!last) return null;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfLast = new Date(new Date(last).getFullYear(), new Date(last).getMonth(), new Date(last).getDate()).getTime();
  return Math.round((startOfToday - startOfLast) / 86400000);
}

export function ranToday(sessions: SessionLike[], now = new Date()): boolean {
  return daysSinceLastRun(sessions, now) === 0;
}

/** "1,3,6" -> [1,3,6] (ISO weekdays, Monday = 1 ... Sunday = 7). */
export function parseDays(text: string | null | undefined): number[] {
  const out = (text ?? "")
    .split(",")
    .map((x) => Number(x.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 7);
  return Array.from(new Set(out)).sort((a, b) => a - b);
}

export const WEEKDAY_LABELS = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"];

/** Spread n training days over the week with the longest possible rests: 3 -> Ma/Do/Za-ish. */
export function suggestDays(n: number): number[] {
  if (n <= 1) return [3];
  if (n === 2) return [2, 5];
  if (n === 3) return [1, 3, 6];
  if (n === 4) return [1, 3, 5, 7];
  return [1, 2, 4, 5, 7].slice(0, n);
}

export function isoWeekday(d: Date): number {
  return d.getDay() === 0 ? 7 : d.getDay();
}
