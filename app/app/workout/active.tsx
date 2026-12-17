// S04 — Active workout: run/walk timer with voice cues and GPS. Drives either
// a bundled plan training (trainingId param) or a client-authored custom
// workout (customWorkoutId param, S07) through the exact same timer/GPS/
// session-step machinery — a custom workout is just a different source of
// steps, not a different flow.
//
// Besides the timer this screen runs: beep + voice cues at every change, spoken
// progress ("nog één minuut", halfway, every kilometre), an optional cadence
// metronome during run blocks, optional auto-pause when you stand still, a sticky
// notification with Pause/Stop buttons, step count and calorie estimate. In test mode
// the GPS is simulated and the clock runs 10x faster.
import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Pressable, ActivityIndicator, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { Pause, Play, Square } from "lucide-react-native";
import { getTrainingById, type PlanStep } from "../../src/data/plan";
import { useWorkoutTimer } from "../../src/hooks/useWorkoutTimer";
import { useGpsTrack } from "../../src/hooks/useGpsTrack";
import { usePedometer } from "../../src/hooks/usePedometer";
import { playBeep } from "../../src/lib/cues";
import { estimateCalories, type IntervalSample } from "../../src/lib/calories";
import { runAutoBackup } from "../../src/lib/autoBackup";
import { rescheduleReminders } from "../../src/lib/reminders";
import { blockAnnouncement, kmAnnouncement } from "../../src/lib/announce";
import { createMetronome, type Metronome } from "../../src/lib/metronome";
import {
  setupWorkoutNotification,
  showWorkoutNotification,
  clearWorkoutNotification,
  onWorkoutNotificationAction,
} from "../../src/lib/workoutNotification";
import {
  startSession,
  finishSession,
  startSessionStep,
  finishSessionStep,
  addRoutePoint,
  getCustomWorkoutSteps,
  getSettings,
} from "../../src/data/repo";

type Settings = NonNullable<Awaited<ReturnType<typeof getSettings>>>;
const TEST_TIME_SCALE = 10;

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
  const [settings, setSettings] = useState<Settings | null>(null);
  const settingsRef = useRef<Settings | null>(null);

  useEffect(() => {
    getSettings().then((s) => {
      settingsRef.current = s ?? null;
      setSettings(s ?? null);
    });
  }, []);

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

  const testMode = Boolean(settings?.testMode);
  const timeScale = testMode ? TEST_TIME_SCALE : 1;

  const { state, togglePause, setPaused, stopNow, stepChangedTo, clearStepChanged } = useWorkoutTimer(
    training?.steps ?? [],
    timeScale
  );
  const currentStep = training?.steps[state.stepIndex];
  const currentKindRef = useRef<"run" | "walk">("walk");
  currentKindRef.current = currentStep?.kind ?? "walk";

  const stepCount = usePedometer(!state.isPaused && !state.isFinished);
  const intervalsRef = useRef<IntervalSample[]>([]);
  const routeSeqRef = useRef(0);
  const { distanceM, speedMps, fixCount } = useGpsTrack(
    !state.isFinished,
    (point) => {
      // Persist every fix as it arrives (not just in a bulk insert at the end)
      // so a killed app loses at most the one in-flight point — this is also
      // what lets tracking survive the screen turning off, since the write
      // happens inside the background task callback just as well as here.
      if (!sessionId) return;
      const seq = routeSeqRef.current++;
      addRoutePoint(sessionId, seq, point);
    },
    {
      paused: state.isPaused,
      simulate: testMode,
      timeScale,
      simSpeedMps: () => (currentKindRef.current === "run" ? 2.8 : 1.4),
    }
  );
  const distanceRef = useRef(0);
  distanceRef.current = distanceM;

  const say = (text: string) => {
    if (settingsRef.current?.voiceOn ?? true) Speech.speak(text, { language: "nl-NL" });
  };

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
      currentStepRowRef.current = { id, distanceAtStart: distanceRef.current, kind, startMs: Date.now() };
    });
  }

  function closeCurrentStep(endedAt: string) {
    const row = currentStepRowRef.current;
    if (!row) return;
    const covered = distanceRef.current - row.distanceAtStart;
    finishSessionStep(row.id, endedAt, covered);
    // In test mode the clock runs faster, so scale wall time back to "workout" time.
    intervalsRef.current.push({
      kind: row.kind,
      seconds: ((Date.now() - row.startMs) / 1000) * timeScale,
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
      playBeep(settingsRef.current?.beepVolume ?? 0.8);
      say(step.kind === "run" ? "Hardlopen maar" : "Nu even wandelen");
    }
    clearStepChanged();
  }, [stepChangedTo, training, sessionId]);

  // Spoken progress inside a block: one minute left, halfway.
  useEffect(() => {
    if (!currentStep || state.isPaused || state.isFinished) return;
    const text = blockAnnouncement(currentStep.kind, currentStep.minutes * 60, state.secondsIntoStep);
    if (text) say(text);
  }, [state.secondsIntoStep]);

  // Every full kilometre, with the pace of that kilometre.
  const kmMarkRef = useRef({ km: 0, elapsed: 0 });
  useEffect(() => {
    const km = Math.floor(distanceM / 1000);
    if (km > kmMarkRef.current.km && !state.isPaused) {
      const pace = state.elapsedSeconds - kmMarkRef.current.elapsed;
      kmMarkRef.current = { km, elapsed: state.elapsedSeconds };
      say(kmAnnouncement(km, pace));
    }
  }, [distanceM]);

  // Cadence metronome: ticks during run blocks only.
  const metroRef = useRef<Metronome | null>(null);
  const [metroReady, setMetroReady] = useState(false);
  useEffect(() => {
    if (!settings?.metronomeOn) return;
    let cancelled = false;
    createMetronome(settings.cadenceBpm, settings.beepVolume)
      .then((m) => {
        if (cancelled) return void m.unload();
        metroRef.current = m;
        setMetroReady(true);
      })
      .catch((e) => console.warn("metronome failed", e));
    return () => {
      cancelled = true;
      metroRef.current?.unload();
      metroRef.current = null;
      setMetroReady(false);
    };
  }, [settings?.metronomeOn, settings?.cadenceBpm]);
  useEffect(() => {
    if (!metroReady) return;
    const shouldTick = currentStep?.kind === "run" && !state.isPaused && !state.isFinished;
    if (shouldTick) metroRef.current?.play();
    else metroRef.current?.pause();
  }, [metroReady, currentStep?.kind, state.isPaused, state.isFinished]);

  // Auto-pause: standing still for ~8 s pauses the clock, moving again resumes it.
  const autoPausedRef = useRef(false);
  const slowFixesRef = useRef(0);
  useEffect(() => {
    if (!settings?.autoPause || state.isFinished || speedMps === null) return;
    if (autoPausedRef.current) {
      if (speedMps > 1.0) {
        autoPausedRef.current = false;
        slowFixesRef.current = 0;
        setPaused(false);
        say("Verder");
      }
      return;
    }
    if (state.isPaused) return; // paused by hand
    slowFixesRef.current = speedMps < 0.5 ? slowFixesRef.current + 1 : 0;
    if (slowFixesRef.current >= 4) {
      autoPausedRef.current = true;
      setPaused(true);
      say("Gepauzeerd");
    }
  }, [fixCount]);

  function onTogglePause() {
    autoPausedRef.current = false;
    slowFixesRef.current = 0;
    togglePause();
  }

  // Sticky notification with Pause/Stop buttons.
  const [notificationReady, setNotificationReady] = useState(false);
  useEffect(() => {
    let off: (() => void) | null = null;
    setupWorkoutNotification().then((ok) => {
      setNotificationReady(ok);
    });
    off = onWorkoutNotificationAction((action) => {
      if (action === "toggle") onTogglePause();
      else stopNow();
    });
    return () => {
      off?.();
      clearWorkoutNotification();
    };
  }, []);
  useEffect(() => {
    if (!notificationReady || !currentStep) return;
    if (state.isFinished) {
      clearWorkoutNotification();
      return;
    }
    const left = currentStep.minutes * 60 - state.secondsIntoStep;
    showWorkoutNotification(
      state.isPaused ? "Training gepauzeerd" : currentStep.kind === "run" ? "Hardlopen" : "Wandelen",
      `Nog ${formatClock(Math.max(0, left))} in dit blok · ${(distanceM / 1000).toFixed(2)} km`
    );
  }, [notificationReady, state.stepIndex, state.isPaused, state.isFinished, Math.floor(state.secondsIntoStep / 15)]);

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
      completed: !state.stoppedEarly,
      stepsCount: stepCount ?? undefined,
      calories: estimateCalories(settingsRef.current?.weightKg, intervalsRef.current) ?? undefined,
      // null (no weight set) stays unset instead of a made-up number. Route points are not
      // passed here: they were already written one by one as they arrived
      // (see addRoutePoint above), which is what keeps them safe through an
      // app kill during a background-tracked run.
    }).then(async () => {
      await rescheduleReminders().catch(() => {});
      runAutoBackup(); // in the background, slow key derivation must not hold up the result screen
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

  const nextStep = training.steps[state.stepIndex + 1];
  const leftInStep = Math.max(0, (currentStep?.minutes ?? 0) * 60 - state.secondsIntoStep);

  return (
    <View className="flex-1 bg-accent items-center justify-center px-6">
      {testMode ? (
        <Text className="text-on-accent/80 text-xs mb-2">Testmodus: nagebootste GPS, 10× sneller</Text>
      ) : null}
      <Text className="text-on-accent/80 text-base mb-2">
        {state.isPaused
          ? autoPausedRef.current
            ? "Gepauzeerd (je staat stil)"
            : "Gepauzeerd"
          : currentStep?.kind === "run"
          ? "Hardlopen"
          : "Wandelen"}
      </Text>
      <Text className="text-on-accent text-hero font-bold mb-2">{formatClock(leftInStep)}</Text>
      <Text className="text-on-accent/80 text-sm mb-1">
        {nextStep
          ? `Straks: ${nextStep.minutes} min ${nextStep.kind === "run" ? "hardlopen" : "wandelen"}`
          : "Laatste blok"}
      </Text>
      <Text className="text-on-accent/80 text-sm mb-10">
        Totaal {formatClock(state.elapsedSeconds)} · {(distanceM / 1000).toFixed(2)} km
        {stepCount != null ? ` · ${stepCount} stappen` : ""}
      </Text>

      <View className="flex-row gap-6">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={state.isPaused ? "Hervatten" : "Pauzeren"}
          onPress={onTogglePause}
          className="w-16 h-16 rounded-full bg-on-accent items-center justify-center"
        >
          {state.isPaused ? <Play color="#00873a" size={28} /> : <Pause color="#00873a" size={28} />}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Training stoppen"
          onPress={() =>
            Alert.alert(
              "Training stoppen?",
              "Een training telt pas mee in je schema als je hem helemaal afmaakt. Als je nu stopt, blijft hij open staan.",
              [
                { text: "Doorgaan", style: "cancel" },
                { text: "Stoppen", style: "destructive", onPress: stopNow },
              ]
            )
          }
          className="w-16 h-16 rounded-full bg-danger items-center justify-center"
        >
          <Square color="#ffffff" size={24} />
        </Pressable>
      </View>
    </View>
  );
}
