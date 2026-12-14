// Calorie estimate from body weight and the intervals actually performed.
// ACSM metabolic equations: oxygen use in ml/kg/min is
//   running: 0.2 * speed + 3.5, walking: 0.1 * speed + 3.5   (speed in m/min)
// and about 5 kcal are burned per litre of oxygen, so kcal/min = VO2 * kg / 200.
// An estimate, not a measurement; without a weight we return null instead of guessing.
export interface IntervalSample {
  kind: "run" | "walk";
  seconds: number;
  distanceM: number;
}

const DEFAULT_SPEED_M_PER_MIN = { run: 150, walk: 80 }; // used when GPS gave no distance

export function estimateCalories(weightKg: number | null | undefined, intervals: IntervalSample[]) {
  if (!weightKg || weightKg < 30 || weightKg > 250) return null;
  let kcal = 0;
  for (const iv of intervals) {
    if (iv.seconds <= 0) continue;
    const minutes = iv.seconds / 60;
    let speed = iv.distanceM / minutes;
    const plausible = iv.kind === "run" ? speed >= 60 && speed <= 400 : speed >= 30 && speed <= 150;
    if (!plausible) speed = DEFAULT_SPEED_M_PER_MIN[iv.kind];
    const vo2 = (iv.kind === "run" ? 0.2 : 0.1) * speed + 3.5;
    kcal += (vo2 * weightKg * minutes) / 200;
  }
  return Math.round(kcal);
}
