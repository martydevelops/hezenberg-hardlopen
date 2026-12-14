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

export interface GpsOptions {
  /** Keep tracking but do not add distance/points (workout paused). */
  paused?: boolean;
  /** Test mode: generate a fake walk/run instead of using the real GPS. */
  simulate?: boolean;
  /** Test mode: how much faster than real time the fake clock runs. */
  timeScale?: number;
  /** Test mode: speed of the fake runner, in m/s, asked on every fix. */
  simSpeedMps?: () => number;
}

export function useGpsTrack(
  active: boolean,
  onPoint?: (point: TrackedPoint, distanceM: number) => void,
  options: GpsOptions = {}
) {
  const [points, setPoints] = useState<TrackedPoint[]>([]);
  const [distanceM, setDistanceM] = useState(0);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [speedMps, setSpeedMps] = useState<number | null>(null);
  const [fixCount, setFixCount] = useState(0);
  const lastPointRef = useRef<TrackedPoint | null>(null);
  const lastFixRef = useRef<{ point: TrackedPoint; ms: number } | null>(null);
  const runningDistanceRef = useRef(0);
  const onPointRef = useRef(onPoint);
  onPointRef.current = onPoint;
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const simulate = Boolean(options.simulate);

  useEffect(() => {
    let cancelled = false;
    let cleanupWatcher: (() => void) | null = null;

    function handleLocation(loc: Location.LocationObject) {
      const point = toPoint(loc);
      const ms = loc.timestamp;

      // Speed from the raw fixes, also while paused, so auto-pause can tell when you move again.
      let speed: number | null = null;
      if (typeof loc.coords.speed === "number" && loc.coords.speed >= 0 && isFinite(loc.coords.speed)) {
        speed = loc.coords.speed;
      } else if (lastFixRef.current && ms > lastFixRef.current.ms) {
        speed = haversineMeters(lastFixRef.current.point, point) / ((ms - lastFixRef.current.ms) / 1000);
      }
      lastFixRef.current = { point, ms };
      setSpeedMps(speed);
      setFixCount((c) => c + 1);

      if (optionsRef.current.paused) {
        lastPointRef.current = point; // so resuming does not add a jump across the pause
        return;
      }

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

    function startSimulation() {
      const scale = optionsRef.current.timeScale ?? 1;
      let lat = 52.0;
      let lng = 5.9;
      let bearing = 0;
      let tick = 0;
      let clock = Date.now();
      const timer = setInterval(() => {
        tick++;
        clock += 2000;
        // Stand still for 8 fixes out of every 60, so auto-pause can be tried out.
        const standing = tick % 60 >= 52;
        const speed = standing ? 0 : (optionsRef.current.simSpeedMps?.() ?? 2.5);
        const d = speed * 2;
        bearing += 0.03;
        lat += (d * Math.cos(bearing)) / 111320;
        lng += (d * Math.sin(bearing)) / (111320 * Math.cos((lat * Math.PI) / 180));
        handleLocation({
          coords: { latitude: lat, longitude: lng, altitude: 20, accuracy: 5, altitudeAccuracy: 5, heading: 0, speed },
          timestamp: clock,
        } as Location.LocationObject);
      }, 2000 / scale);
      cleanupWatcher = () => clearInterval(timer);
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
      if (cancelled) return;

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
        cleanupWatcher = () => sub.remove();
      }
    }

    if (active) {
      if (simulate) startSimulation();
      else start();
    }

    return () => {
      cancelled = true;
      setActiveLocationHandler(null);
      cleanupWatcher?.();
      if (!simulate) {
        Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK)
          .then((started) => {
            if (started) return Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
          })
          .catch(() => {
            // Nothing to stop, or task manager unavailable in this environment — fine.
          });
      }
    };
  }, [active, simulate]);

  return { points, distanceM, permissionDenied, speedMps, fixCount };
}
