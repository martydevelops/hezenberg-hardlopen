// Step count while a workout is running. Pedometer updates are not delivered while the
// app is in the background, so with the screen off the count can fall short; we report
// what the sensor gave us and null when it never reported anything.
import { useEffect, useRef, useState } from "react";
import { Pedometer } from "expo-sensors";

export function usePedometer(active: boolean) {
  const [steps, setSteps] = useState<number | null>(null);
  const bankedRef = useRef(0); // steps from earlier subscriptions (pauses)
  const lastRef = useRef(0);
  const gotAnyRef = useRef(false);

  useEffect(() => {
    if (!active) return;
    let sub: { remove: () => void } | null = null;
    let cancelled = false;
    (async () => {
      try {
        if (!(await Pedometer.isAvailableAsync())) return;
        const perm = await Pedometer.requestPermissionsAsync();
        if (!perm.granted || cancelled) return;
        lastRef.current = 0;
        sub = Pedometer.watchStepCount((r) => {
          lastRef.current = r.steps;
          gotAnyRef.current = true;
          setSteps(bankedRef.current + r.steps);
        });
      } catch (e) {
        console.warn("pedometer unavailable", e);
      }
    })();
    return () => {
      cancelled = true;
      sub?.remove();
      bankedRef.current += lastRef.current;
      lastRef.current = 0;
    };
  }, [active]);

  return gotAnyRef.current ? steps : null;
}
