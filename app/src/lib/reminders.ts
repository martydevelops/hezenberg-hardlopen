// Local training reminders — one-off local notifications on the chosen training days. expo-notifications schedules and fires these entirely on
// the device; nothing is sent anywhere, and nothing needs a push token or a
// server. Simpler than the original's per-weekday "trainingsdagen" schedule
// (documented as a deliberate simplification in build-log.md): one time, every
// day, which the person can still turn off whenever they don't want to run.
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { getSettings, getSessionHistory, getSkippedTrainings } from "../data/repo";
import { doneSet, isoWeekday, nextTraining, parseDays, ranToday } from "./schedule";

const REMINDER_IDENTIFIER = "hezenberg-daily-training-reminder";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.status === "granted") return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === "granted";
}

function parseTime(hhmm: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

const ID_PREFIX = "hezenberg-rem-";
const DAYS_AHEAD = 21;

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

function dayKey(d: Date) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

/**
 * Cancels every reminder this app scheduled and plants new one-off reminders for the
 * next three weeks: only on the chosen training days, never on a day you already ran,
 * and never for a time that has passed. Cheap, so it is called on app start, after each
 * finished session and after every settings change.
 */
export async function rescheduleReminders(now = new Date()): Promise<boolean> {
  const settings = await getSettings();
  await cancelAllReminders();
  if (!settings?.remindersEnabled) return true;

  const time = parseTime(settings.reminderTime ?? "18:00");
  const days = parseDays(settings.trainingDays);
  if (!time || days.length === 0) return false;
  if (!(await requestNotificationPermission())) return false;
  await ensureAndroidChannel();

  const sessions = await getSessionHistory(1000);
  const done = doneSet(sessions);
  const skipped = await getSkippedTrainings();
  const next = nextTraining(done, skipped);
  const ranToday_ = ranToday(sessions, now);

  for (let i = 0; i < DAYS_AHEAD; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, time.hour, time.minute, 0);
    if (!days.includes(isoWeekday(d))) continue;
    if (d.getTime() <= now.getTime()) continue;
    if (i === 0 && ranToday_) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: ID_PREFIX + dayKey(d),
      content: {
        title: "Tijd om te lopen",
        body: next
          ? `Vandaag staat ${next.title.toLowerCase()} op het schema. Kleine stappen tellen ook.`
          : "Vandaag staat een training op je schema. Kleine stappen tellen ook.",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: d,
        channelId: "training-reminders",
      },
    });
  }
  return true;
}

export async function cancelAllReminders() {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of all) {
    if (n.identifier.startsWith(ID_PREFIX) || n.identifier === REMINDER_IDENTIFIER) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {});
    }
  }
}

export function isValidTime(hhmm: string) {
  return parseTime(hhmm) !== null;
}

// Android needs a notification channel for anything beyond the default
// behaviour; harmless to call repeatedly, and a no-op on iOS.
export async function ensureAndroidChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("training-reminders", {
    name: "Trainingsherinneringen",
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}
