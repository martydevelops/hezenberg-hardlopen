// A single one-off GPS fix (not continuous tracking) — used to center the
// reach-estimate circle on the training-detail screen, before a run starts.
// Separate from useGpsTrack, which is for the continuous in-run track.
import { useEffect, useState } from "react";
import * as Location from "expo-location";

export function useCurrentLocationOnce(enabled: boolean) {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [denied, setDenied] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled || location) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        if (!cancelled) {
          setDenied(true);
          setLoading(false);
        }
        return;
      }
      const pos = await Location.getLastKnownPositionAsync().then(
        (p) => p ?? Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
      );
      if (!cancelled) {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { location, denied, loading };
}
