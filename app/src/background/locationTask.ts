// Background location task, defined at module scope as expo-task-manager
// requires (TaskManager.defineTask must run before the task is started, and
// must run on every JS bundle load, including a background relaunch).
//
// This is the piece that lets GPS tracking keep working with the screen off
// or the app backgrounded — flagged throughout this project as the riskiest
// technical part. It cannot be verified in this cloud sandbox (no device),
// so treat it as "written to the documented Expo pattern," not "proven" —
// see build-log.md for exactly what to check on a real device first.
import * as TaskManager from "expo-task-manager";
import type { LocationObject } from "expo-location";

export const BACKGROUND_LOCATION_TASK = "hezenberg-background-location";

type LocationHandler = (location: LocationObject) => void;

// A single active handler at a time — this app only ever tracks one workout
// session at once, so a module-level ref is simpler and safer than a pub/sub
// system here.
let activeHandler: LocationHandler | null = null;

export function setActiveLocationHandler(handler: LocationHandler | null) {
  activeHandler = handler;
}

// Defining the task at import time (not inside a component) is required —
// expo-task-manager needs this registered before JS has even rendered
// anything, so it also fires correctly after the OS relaunches the app in
// the background to deliver a location update.
TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.warn("[locationTask] error:", error.message);
    return;
  }
  if (!data) return;
  const { locations } = data as { locations: LocationObject[] };
  if (!activeHandler) return;
  for (const location of locations) {
    activeHandler(location);
  }
});
