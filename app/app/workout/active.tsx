// S04 — Active workout: run/walk timer with voice cues and GPS. Drives either
// a bundled plan training (trainingId param) or a client-authored custom
// workout (customWorkoutId param, S07) through the exact same timer/GPS/
// session-step machinery — a custom workout is just a different source of
// steps, not a different flow.
import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { Pause, Play, Square } from "lucide-react-native";
import { getTrainingById, type PlanStep } from "../../src/data/plan";
import { useWorkoutTimer } from "../../src/hooks/useWorkoutTimer";
import { usePedometer } from "../../src/hooks/usePedometer";
import { playBeep } from "../../src/lib/cues";
import { estimateCalories, type IntervalSample } from "../../src/lib/calories";
import { useGpsTrack } from "../../src/hooks/useGpsTrack";
import {
  startSession,
  finishSession,
  startSessionStep,
  finishSessionStep,
  addRoutePoint,
  getCustomWorkoutSteps,
  getSettings,
} from "../../src/data/repo";

function formatClock(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const s = Math.floor(totalSeconds % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

export default function ActiveWorkoutScreen() {
  const { trainingId, customWorkoutId } = useLocalSearchParams<{
    trainingId?: string;
    customWorkoutId?: string;
  }>();
  const router = useRouter();
  const planTraining = useMemo(() => (trainingId ? getTrainingById(trainingId) : undefined), [
    trainingId,
  ]);
  const [customSteps, setCustomSteps] = useState<PlanStep[] | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const startedAtRef = useRef<string>(new Date().toISOString());

  useEffect(() => {
    if (!customWorkoutId) return;
    getCustomWorkoutSteps(customWorkoutId).then((rows) => {
      setCustomSteps(rows.map((r) => ({ kind: r.kind as PlanStep["kind"], minutes: r.minutes })));
    });
  }, [customWorkoutId]);

  // "training" here just means "the step sequence driving this session" —
  // it comes from the bundled plan, or from a custom workout's own rows.
  const steps = trainingId ? planTraining?.steps : customSteps ?? undefined;
  const stillLoadingCustom = Boolean(customWorkoutId) && customSteps === null;
  const training = steps ? { steps } : undefined;

  const { state, togglePause, stopNow, stepChangedTo, clearStepChanged } = useWorkoutTimer(
    training?.steps ?? []
  );
  const routeSeqRef = useRef(0);
  const steps_ = usePedometer(!state.isPaused && !state.isFinished);
  const settingsRef = useRef<{ voiceOn: boolean; beepVolume: number; weightKg: number | null }>({
    voiceOn: true,
    beepVolume: 0.8,
    weightKg: null,
  });
  const intervalsRef = useRef<IntervalSample[]>([]);
  useEffect(() => {
    getSettings().then((s) => {
      if (s) settingsRef.current = { voiceOn: s.voiceOn, beepVolume: s.beepVolume, weightKg: s.weightKg ?? null };
    });
  }, []);
  const { distanceM } = useGpsTrack(!state.isPaused && !state.isFinished, (point) => {
    // Persist every fix as it arrives (not just in a bulk insert at the end)
    // so a killed app loses at most the one in-flight point — this is also
    // what lets tracking survive the screen turning off, since the write
    // happens inside the background task callback just as well as here.
    if (!sessionId) return;
    const seq = routeSeqRef.current++;
    addRoutePoint(sessionId, seq, point);
  });

  // Tracks the session_steps row for the interval currently in progress, plus
  // the total distance at the moment that interval started — so when it
  // closes we can write exactly how far THAT interval covered, not the
  // session's running total.
  const currentStepRowRef = useRef<{
    id: string;
    distanceAtStart: number;
    kind: "run" | "walk";
    startMs: number;
  } | null>(null);

  useEffect(() => {
    // Wait until we actually have a non-empty step sequence (either the
    // bundled plan loaded synchronously, or the custom workout's rows
    // arrived) before creating the session row.
    if (!training || sessionId) return;
    startSession({
      trainingRef: trainingId || undefined,
      customWorkoutId: customWorkoutId || undefined,
      isFreestyle: false,
    }).then(setSessionId);
  }, [training, trainingId, customWorkoutId, sessionId]);

  function openStep(seq: number, kind: "run" | "walk", sid: string) {
    const now = new Date().toISOString();
    startSessionStep({ sessionId: sid, seq, kind, startedAt: now }).then((id) => {
      currentStepRowRef.current = { id, distanceAtStart: distanceM, kind, startMs: Date.now() };
    });
  }

  function closeCurrentStep(endedAt: string) {
    if (!currentStepRowRef.current) return;
    const covered = distanceM - currentStepRowRef.current.distanceAtStart;
    finishSessionStep(currentStepRowRef.current.id, endedAt, covered);
    intervalsRef.current.push({
      kind: currentStepRowRef.current.kind,
      seconds: (Date.now() - currentStepRowRef.current.startMs) / 1000,
      distanceM: covered,
    });
    currentStepRowRef.current = null;
  }

  // Interval 0 opens as soon as the session exists — it never goes through
  // stepChangedTo, which only fires on a *change* away from the first index.
  useEffect(() => {
    if (!training || !sessionId || currentStepRowRef.current) return;
    const firstStep = training.steps[0];
    if (firstStep) openStep(0, firstStep.kind, sessionId);
  }, [training, sessionId]);

  useEffect(() => {
    if (!training || stepChangedTo === null) return;
    const step = training.steps[stepChangedTo];
    const now = new Date().toISOString();

    closeCurrentStep(now);
    if (step && sessionId) openStep(stepChangedTo, step.kind, sessionId);
    if (step) {
      playBeep(settingsRef.current.beepVolume);
      if (settingsRef.current.voiceOn) {
        Speech.speak(step.kind === "run" ? "Hardlopen maar" : "Nu even wandelen", { language: "nl-NL" });
      }
    }
    clearStepChanged();
  }, [stepChangedTo, training, sessionId]);

  useEffect(() => {
    if (!state.isFinished || !sessionId) return;
    const endedAt = new Date().toISOString();
    closeCurrentStep(endedAt);

    const avgSpeedMps = state.elapsedSeconds > 0 ? distanceM / state.elapsedSeconds : undefined;
    finishSession(sessionId, {
      startedAt: startedAtRef.current,
      endedAt,
      distanceM,
      avgSpeedMps,
      stepsCount: steps_ ?? undefined,
      calories: estimateCalories(settingsRef.current.weightKg, intervalsRef.current) ?? undefined,
      // null (no weight set) stays unset instead of a made-up number. Route points are not
      // passed here: they were already written one by one as they arrived
      // (see addRoutePoint above), which is what keeps them safe through an
      // app kill during a background-tracked run.
    }).then(() => {
      router.replace({ pathname: "/workout/result", params: { sessionId } });
    });
  }, [state.isFinished]);

  if (stillLoadingCustom) {
    return (
      <View className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator color="#00873a" />
      </View>
    );
  }

  if (!training) {
    return (
      <View className="flex-1 bg-bg items-center justify-center px-6">
        <Text className="text-danger text-base text-center">
          {customWorkoutId ? "Deze workout heeft geen blokken (meer)." : "Training niet gevonden."}
        </Text>
      </View>
    );
  }

  const currentStep = training.steps[state.stepIndex];

  return (
    <View className="flex-1 bg-accent items-center justify-center px-6">
      <Text className="text-on-accent/80 text-base mb-2">
        {currentStep?.kind === "run" ? "Hardlopen" : "Wandelen"}
      </Text>
      <Text className="text-on-accent text-hero font-bold mb-6">
        {formatClock(state.secondsIntoStep)}
      </Text>
      <Text className="text-on-accent/80 text-sm mb-10">
        Totaal {formatClock(state.elapsedSeconds)} · {(distanceM / 1000).toFixed(2)} km
      </Text>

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
