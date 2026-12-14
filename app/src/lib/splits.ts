// Kilometre splits from the recorded route. Gaps of more than GAP_S between two
// points are treated as a pause and do not count towards the time of a split.
export interface TimedPoint {
  lat: number;
  lng: number;
  recordedAt: string;
}

export interface Split {
  km: number; // 1-based; the last one may be partial
  seconds: number;
  distanceM: number;
  paceSecPerKm: number;
  partial: boolean;
}

const GAP_S = 30;

function haversine(a: TimedPoint, b: TimedPoint) {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function computeSplits(points: TimedPoint[]): Split[] {
  const splits: Split[] = [];
  let dist = 0;
  let secs = 0;
  let splitDist = 0;
  let splitSecs = 0;
  for (let i = 1; i < points.length; i++) {
    const d = haversine(points[i - 1], points[i]);
    const dt = (new Date(points[i].recordedAt).getTime() - new Date(points[i - 1].recordedAt).getTime()) / 1000;
    if (!(dt > 0)) continue;
    const t = dt > GAP_S ? 0 : dt; // pause: distance still counts, time does not
    let remaining = d;
    let remainingT = t;
    while (splitDist + remaining >= 1000) {
      const need = 1000 - splitDist;
      const frac = remaining > 0 ? need / remaining : 0;
      const tPart = remainingT * frac;
      splits.push({
        km: splits.length + 1,
        seconds: splitSecs + tPart,
        distanceM: 1000,
        paceSecPerKm: splitSecs + tPart,
        partial: false,
      });
      remaining -= need;
      remainingT -= tPart;
      splitDist = 0;
      splitSecs = 0;
    }
    splitDist += remaining;
    splitSecs += remainingT;
    dist += d;
    secs += t;
  }
  if (splitDist >= 100 && splitSecs > 0) {
    splits.push({
      km: splits.length + 1,
      seconds: splitSecs,
      distanceM: splitDist,
      paceSecPerKm: (splitSecs / splitDist) * 1000,
      partial: true,
    });
  }
  return splits;
}

export function formatPaceSec(secPerKm: number) {
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return s === 60 ? `${m + 1}:00` : `${m}:${s.toString().padStart(2, "0")}`;
}
