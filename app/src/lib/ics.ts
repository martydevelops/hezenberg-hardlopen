// Export the rest of the schedule as an .ics file, so it can go into any calendar app.
// Trainings are laid out on the chosen training days, starting from today, in schedule order.
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { trainings, totalMinutes } from "../data/plan";
import { getSettings, getSessionHistory, getSkippedTrainings } from "../data/repo";
import { doneSet, isoWeekday, parseDays } from "./schedule";

function pad(n: number) {
  return n.toString().padStart(2, "0");
}
function stamp(d: Date) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}
function utcStamp(d: Date) {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

export function buildIcs(
  remaining: { id: string; title: string; minutes: number }[],
  days: number[],
  hour: number,
  minute: number,
  from = new Date()
): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hezenberg Hardlopen//NL", "CALSCALE:GREGORIAN"];
  let i = 0;
  for (let offset = 0; i < remaining.length && offset < 400; offset++) {
    const start = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset, hour, minute, 0);
    if (!days.includes(isoWeekday(start))) continue;
    if (start.getTime() <= from.getTime()) continue;
    const t = remaining[i++];
    const end = new Date(start.getTime() + (t.minutes + 10) * 60000);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${t.id}@hezenberg-hardlopen`,
      `DTSTAMP:${utcStamp(from)}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:Hardlopen: ${t.title}`,
      `DESCRIPTION:${t.minutes} minuten, waarvan wandelen en hardlopen om en om.`,
      "BEGIN:VALARM",
      "TRIGGER:-PT30M",
      "ACTION:DISPLAY",
      "DESCRIPTION:Straks hardlopen",
      "END:VALARM",
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

export async function shareScheduleAsIcs(): Promise<boolean> {
  const settings = await getSettings();
  const days = parseDays(settings?.trainingDays);
  const [h, m] = (settings?.reminderTime ?? "18:00").split(":").map(Number);
  const done = doneSet(await getSessionHistory(1000));
  const skipped = await getSkippedTrainings();
  const remaining = trainings
    .filter((t) => !done.has(t.id) && !skipped.has(t.id))
    .map((t) => ({ id: t.id, title: t.title, minutes: totalMinutes(t.steps) }));
  if (days.length === 0 || remaining.length === 0) return false;
  const text = buildIcs(remaining, days, h || 18, m || 0);
  const uri = `${FileSystem.cacheDirectory}hezenberg-schema.ics`;
  await FileSystem.writeAsStringAsync(uri, text, { encoding: FileSystem.EncodingType.UTF8 });
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(uri, { mimeType: "text/calendar", dialogTitle: "Schema naar agenda" });
  return true;
}
