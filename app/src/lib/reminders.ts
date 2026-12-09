// Local training reminders — a single repeating daily local notification at
// the chosen time. expo-notifications schedules and fires these entirely on
// the device; nothing is sent anywhere, and nothing needs a push token or a
// server. Simpler than the original's per-weekday "trainingsdagen" schedule
// (documented as a deliberate simplification in build-log.md): one time, every
// day, which the person can still turn off whenever they don't want to run.
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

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

export async function scheduleDailyReminder(hhmm: string): Promise<boolean> {
  const parsed = parseTime(hhmm);
  if (!parsed) return false;

  const granted = await requestNotificationPermission();
  if (!granted) return false;

  await Notifications.cancelScheduledNotificationAsync(REMINDER_IDENTIFIER).catch(() => {});

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_IDENTIFIER,
    content: {
      title: "Tijd om te lopen",
      body: "Je staat ingepland voor een training vandaag. Kleine stappen tellen ook.",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: parsed.hour,
      minute: parsed.minute,
    },
  });
  return true;
}

export async function cancelDailyReminder() {
  await Notifications.cancelScheduledNotificationAsync(REMINDER_IDENTIFIER).catch(() => {});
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
