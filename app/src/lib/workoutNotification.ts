// One ongoing (sticky) notification while a training runs, with Pause and Stop buttons so
// the workout can be controlled from the lock screen. Uses a quiet channel so the regular
// updates never make a sound. The GPS foreground service has its own notification.
import * as Notifications from "expo-notifications";

const ID = "workout-ongoing";
const CHANNEL = "workout";
const CATEGORY = "workout";
let ready = false;

export async function setupWorkoutNotification() {
  if (ready) return true;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) {
      const asked = await Notifications.requestPermissionsAsync();
      if (!asked.granted) return false;
    }
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Lopende training",
      importance: Notifications.AndroidImportance.LOW,
      sound: null,
      vibrationPattern: null,
      enableVibrate: false,
    });
    await Notifications.setNotificationCategoryAsync(CATEGORY, [
      { identifier: "toggle", buttonTitle: "Pauze / verder", options: { opensAppToForeground: false } },
      { identifier: "stop", buttonTitle: "Stop", options: { opensAppToForeground: true } },
    ]);
    ready = true;
  } catch (e) {
    console.warn("workout notification setup failed", e);
  }
  return ready;
}

export async function showWorkoutNotification(title: string, body: string) {
  if (!ready) return;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: {
        title,
        body,
        categoryIdentifier: CATEGORY,
        sticky: true,
        autoDismiss: false,
        priority: Notifications.AndroidNotificationPriority.LOW,
      },
      trigger: { channelId: CHANNEL },
    });
  } catch (e) {
    console.warn("workout notification failed", e);
  }
}

export async function clearWorkoutNotification() {
  try {
    await Notifications.cancelScheduledNotificationAsync(ID);
    await Notifications.dismissNotificationAsync(ID);
  } catch {
    // nothing to clear
  }
}

export function onWorkoutNotificationAction(handler: (action: "toggle" | "stop") => void) {
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    if (r.notification.request.identifier !== ID) return;
    if (r.actionIdentifier === "toggle" || r.actionIdentifier === "stop") handler(r.actionIdentifier);
  });
  return () => sub.remove();
}
