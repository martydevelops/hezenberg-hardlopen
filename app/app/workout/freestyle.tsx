// S08 — Freestyle: run without a training plan. No step cycling, no voice
// cues per block — just a running clock, GPS, pause/resume/stop, written as
// one session_step of kind 'run' spanning the whole thing, exactly like a
// plan session's single "run" interval would be. Reuses useWorkoutTimer with
// a single open-ended step (Infinity minutes) so stopping is always manual.
import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Pause, Play, Square } from "lucide-react-native";
import { useWorkoutTimer } from "../../src/hooks/useWorkoutTimer";
import { usePedometer } from "../../src/hooks/usePedometer";
import { estimateCalories } from "../../src/lib/calories";
import { useGpsTrack } from "../../src/hooks/useGpsTrack";
import { runAutoBackup } from "../../src/lib/autoBackup";
import {
  startSession,
  finishSession,
  startSessionStep,
  finishSessionStep,
  addRoutePoint,
  getSettings,
} from "../../src/data/repo";
import type { PlanStep } from "../../src/data/plan";

const FREESTYLE_STEPS: PlanStep[] = [{ kind: "run", minutes: Infinity }];

function formatClock(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60)
    .toString()
    .padStart(2, "0");
  const s = Math.floor(totalSeconds % 60)
    .toString()
    .padStart(2, "0");
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
}

export default function FreestyleWorkoutScreen() {
  const router = useRouter();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const startedAtRef = useRef<string>(new Date().toISOString());
  const stepRowRef = useRef<string | null>(null);
  const routeSeqRef = useRef(0);

  const { state, togglePause, stopNow } = useWorkoutTimer(FREESTYLE_STEPS);
  const stepCount = usePedometer(!state.isPaused && !state.isFinished);
  const { distanceM } = useGpsTrack(
    !state.isFinished,
    (point) => {
      if (!sessionId) return;
      addRoutePoint(sessionId, routeSeqRef.current++, point);
    },
    { paused: state.isPaused }
  );

  useEffect(() => {
    startSession({ isFreestyle: true }).then((id) => {
      setSessionId(id);
      startSessionStep({ sessionId: id, seq: 0, kind: "run", startedAt: startedAtRef.current }).then(
        (stepId) => {
          stepRowRef.current = stepId;
        }
      );
    });
  }, []);

  useEffect(() => {
    if (!state.isFinished || !sessionId) return;
    const endedAt = new Date().toISOString();
    if (stepRowRef.current) {
      finishSessionStep(stepRowRef.current, endedAt, distanceM);
    }
    const avgSpeedMps = state.elapsedSeconds > 0 ? distanceM / state.elapsedSeconds : undefined;
    getSettings()
      .then((s) =>
        estimateCalories(s?.weightKg, [
          { kind: "run", seconds: state.elapsedSeconds, distanceM },
        ])
      )
      .catch(() => null)
      .then((calories) =>
        finishSession(sessionId, {
          isFreestyle: true,
          startedAt: startedAtRef.current,
          endedAt,
          distanceM,
          avgSpeedMps,
          stepsCount: stepCount ?? undefined,
          calories: calories ?? undefined,
        })
      )
      .then(() => {
        runAutoBackup();
        router.replace({ pathname: "/workout/result", params: { sessionId } });
      });
  }, [state.isFinished]);

  return (
    <View className="flex-1 bg-accent items-center justify-center px-6">
      <Text className="text-on-accent/80 text-base mb-2">Vrij lopen</Text>
      <Text className="text-on-accent text-hero font-bold mb-6">
        {formatClock(state.elapsedSeconds)}
      </Text>
      <Text className="text-on-accent/80 text-sm mb-10">{(distanceM / 1000).toFixed(2)} km</Text>

      <View className="flex-row gap-6">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={state.isPaused ? "Hervatten" : "Pauzeren"}
          onPress={togglePause}
          className="w-16 h-16 rounded-full bg-on-accent items-center justify-center"
        >
          {state.isPaused ? <Play color="#00873a" size={28} /> : <Pause color="#00873a" size={28} />}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Training stoppen"
          onPress={stopNow}
          className="w-16 h-16 rounded-full bg-danger items-center justify-center"
        >
          <Square color="#ffffff" size={24} />
        </Pressable>
      </View>
    </View>
  );
}
