// A deliberately simple, fully local "isochrone": a circle of radius =
// pace × time, not a true street-network reachability polygon. No routing
// engine, no online isochrone API, no location data leaves the device — see
// recon.md/architecture.md for why a real street-network isochrone was
// rejected (needs either an online service or a heavy offline routing
// engine + map data bundle, neither of which fits this app's "nothing leaves
// the device, keep it light" constraints). This trades precision for being
// free, instant and 100% local.
export function estimateReachRadiusM(paceMinPerKm: number, minutes: number): number {
  if (paceMinPerKm <= 0 || minutes <= 0) return 0;
  const km = minutes / paceMinPerKm;
  return km * 1000;
}

// Default assumption until the client has run enough sessions for a real
// personal pace — a brisk walk/run mix, deliberately conservative (slower
// than average) so the estimate doesn't overpromise on day one.
export const DEFAULT_ASSUMED_PACE_MIN_PER_KM = 8;
