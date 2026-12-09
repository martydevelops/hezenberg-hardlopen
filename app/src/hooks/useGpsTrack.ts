// GPS tracking for an active workout, foreground AND background.
//
// Background behaviour (screen off, app switched away) uses the Expo-
// documented pattern: Location.startLocationUpdatesAsync registers a native
// location watcher that keeps running via an Android foreground service
// (and iOS background location mode — both already declared in app.json),
// and delivers updates to the task defined in locationTask.ts even when no
// screen of this app is visible. That task forwards each point to whichever
// handler this hook has registered.
//
// This cannot be exercised in this sandbox (no device/emulator) — written
// to the documented pattern, not device-verified. See build-log.md.
import { useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import {
  BACKGROUND_LOCATION_TASK,
  setActiveLocationHandler,
} from "../background/locationTask";

export interface TrackedPoint {
  lat: number;
  lng: number;
  elevationM?: number;
  recordedAt: string;
}

function haversineMeters(a: TrackedPoint, b: TrackedPoint) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function toPoint(loc: Location.LocationObject): TrackedPoint {
  return {
    lat: loc.coords.latitude,
    lng: loc.coords.longitude,
    elevationM: loc.coords.altitude ?? undefined,
    recordedAt: new Date(loc.timestamp).toISOString(),
  };
}

export function useGpsTrack(active: boolean, onPoint?: (point: TrackedPoint, distanceM: number) => void) {
  const [points, setPoints] = useState<TrackedPoint[]>([]);
  const [distanceM, setDistanceM] = useState(0);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const lastPointRef = useRef<TrackedPoint | null>(null);
  const runningDistanceRef = useRef(0);
  const onPointRef = useRef(onPoint);
  onPointRef.current = onPoint;

  useEffect(() => {
    let cancelled = false;

    function handleLocation(loc: Location.LocationObject) {
      const point = toPoint(loc);
      let newDistance = runningDistanceRef.current;
      if (lastPointRef.current) {
        newDistance += haversineMeters(lastPointRef.current, point);
      }
      lastPointRef.current = point;
      runningDistanceRef.current = newDistance;
      setPoints((prev) => [...prev, point]);
      setDistanceM(newDistance);
      onPointRef.current?.(point, newDistance);
    }

    async function start() {
      const fg = await Location.requestForegroundPermissionsAsync();
      if (fg.status !== "granted") {
        if (!cancelled) setPermissionDenied(true);
        return;
      }
      // Background permission is optional — if denied, we still track while
      // the app is in the foreground, we just won't survive the screen
      // turning off. Ask, but don't block on it.
      let canUseBackground = false;
      try {
        const bg = await Location.requestBackgroundPermissionsAsync();
        canUseBackground = bg.status === "granted";
      } catch {
        canUseBackground = false;
      }

      setActiveLocationHandler(handleLocation);

      if (canUseBackground) {
        await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 2000,
          distanceInterval: 3,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: "Training loopt",
            notificationBody: "GPS blijft actief, ook met het scherm uit.",
          },
        });
      } else {
        // Foreground-only fallback: a plain watcher, same as before.
        const sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 3 },
          handleLocation
        );
        // Store on the handler ref's closure via a cleanup variable below.
        cleanupWatcher = () => sub.remove();
      }
    }

    let cleanupWatcher: (() => void) | null = null;
    if (active) start();

    return () => {
      cancelled = true;
      setActiveLocationHandler(null);
      cleanupWatcher?.();
      Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK)
        .then((started) => {
          if (started) return Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
        })
        .catch(() => {
          // Nothing to stop, or task manager unavailable in this environment — fine.
        });
      lastPointRef.current = null;
      runningDistanceRef.current = 0;
    };
  }, [active]);

  return { points, distanceM, permissionDenied };
}
