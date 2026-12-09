// Weekly bucketing for S11's distance/duration-over-time charts. Weeks run
// Monday to Sunday; weeks with no finished sessions still appear, at zero,
// so a gap reads as "no training that week" rather than disappearing.
export interface WeeklyTotals {
  weekLabel: string;
  distanceKm: number;
  durationMin: number;
  sessionCount: number;
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // 0 = Monday
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d;
}

export function buildWeeklyTotals(
  sessions: Array<{ startedAt: string; endedAt: string | null; distanceM: number | null }>,
  weekCount = 8
): WeeklyTotals[] {
  const now = new Date();
  const thisWeekStart = startOfWeek(now);
  const weeks: WeeklyTotals[] = [];
  for (let i = weekCount - 1; i >= 0; i--) {
    const start = new Date(thisWeekStart);
    start.setDate(start.getDate() - i * 7);
    weeks.push({
      weekLabel: `${start.getDate()}/${start.getMonth() + 1}`,
      distanceKm: 0,
      durationMin: 0,
      sessionCount: 0,
    });
  }

  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  for (const s of sessions) {
    if (!s.endedAt) continue;
    const started = new Date(s.startedAt);
    const weekStart = startOfWeek(started);
    const diffWeeks = Math.round((thisWeekStart.getTime() - weekStart.getTime()) / msPerWeek);
    const idx = weekCount - 1 - diffWeeks;
    if (idx < 0 || idx >= weekCount) continue;
    const durationMin = (new Date(s.endedAt).getTime() - started.getTime()) / 60000;
    weeks[idx].distanceKm += (s.distanceM ?? 0) / 1000;
    weeks[idx].durationMin += durationMin;
    weeks[idx].sessionCount += 1;
  }

  return weeks.map((w) => ({
    ...w,
    distanceKm: Math.round(w.distanceKm * 10) / 10,
    durationMin: Math.round(w.durationMin),
  }));
}
