// Personal records, computed from the local session history — the local
// replacement for what a Strava profile would have shown. No account, no
// server: every number here comes from this device's own encrypted database.
//
// Definition (pick one, document it, don't change it quietly later or old
// records stop being comparable to new ones — see architecture.md "the parts
// that bite"): "fastest pace" is the average pace during RUN intervals only,
// for sessions where total running distance is at least 500m (short enough
// not to exclude Level 1, long enough that GPS noise doesn't produce a freak
// result from a 10-second burst).
import { getSessionHistory } from "./repo";
import { getSessionSteps } from "./repo";

export interface PersonalRecords {
  fastestPaceMinPerKm: number | null;
  fastestPaceSessionId: string | null;
  longestDistanceM: number | null;
  longestDistanceSessionId: string | null;
  longestDurationMin: number | null;
  longestDurationSessionId: string | null;
}

const MIN_RUN_DISTANCE_FOR_PACE_M = 500;

export async function computePersonalRecords(): Promise<PersonalRecords> {
  const sessions = await getSessionHistory(500);
  const finished = sessions.filter((s) => s.endedAt);

  const records: PersonalRecords = {
    fastestPaceMinPerKm: null,
    fastestPaceSessionId: null,
    longestDistanceM: null,
    longestDistanceSessionId: null,
    longestDurationMin: null,
    longestDurationSessionId: null,
  };

  for (const session of finished) {
    const distanceM = session.distanceM ?? 0;
    const durationMin =
      (new Date(session.endedAt!).getTime() - new Date(session.startedAt).getTime()) / 60000;

    if (records.longestDistanceM === null || distanceM > records.longestDistanceM) {
      records.longestDistanceM = distanceM;
      records.longestDistanceSessionId = session.id;
    }
    if (records.longestDurationMin === null || durationMin > records.longestDurationMin) {
      records.longestDurationMin = durationMin;
      records.longestDurationSessionId = session.id;
    }

    const steps = await getSessionSteps(session.id);
    const runSteps = steps.filter((s) => s.kind === "run" && s.endedAt && s.distanceM);
    const runDistanceM = runSteps.reduce((sum, s) => sum + (s.distanceM ?? 0), 0);
    const runSeconds = runSteps.reduce(
      (sum, s) => sum + (new Date(s.endedAt!).getTime() - new Date(s.startedAt).getTime()) / 1000,
      0
    );
    if (runDistanceM >= MIN_RUN_DISTANCE_FOR_PACE_M && runSeconds > 0) {
      const paceMinPerKm = runSeconds / 60 / (runDistanceM / 1000);
      if (records.fastestPaceMinPerKm === null || paceMinPerKm < records.fastestPaceMinPerKm) {
        records.fastestPaceMinPerKm = paceMinPerKm;
        records.fastestPaceSessionId = session.id;
      }
    }
  }

  return records;
}
