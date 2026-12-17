// Drives the active-workout timer through a training's steps. Foreground-only
// for this vertical slice: it ticks with setInterval while the screen is
// mounted. Reliable timing with the screen off or the app backgrounded needs
// expo-task-manager + a foreground service notification (see
// replica/architecture.md, "the parts that bite" / build order item 1) —
// flagged in build-log.md as the next hard problem to solve, not silently
// skipped.
import { useEffect, useRef, useState } from "react";
import type { PlanStep } from "../data/plan";

export interface TimerState {
  stepIndex: number;
  secondsIntoStep: number;
  elapsedSeconds: number;
  isPaused: boolean;
  isFinished: boolean;
  stoppedEarly: boolean; // true when the person pressed stop before the last block ended
}

// timeScale > 1 runs the clock faster (test mode); 1 is real time.
export function useWorkoutTimer(steps: PlanStep[], timeScale = 1) {
  const [state, setState] = useState<TimerState>({
    stepIndex: 0,
    secondsIntoStep: 0,
    elapsedSeconds: 0,
    isPaused: false,
    isFinished: steps.length === 0,
    stoppedEarly: false,
  });
  const lastStepIndexRef = useRef(0);
  const [stepChangedTo, setStepChangedTo] = useState<number | null>(null);

  // Steps can arrive asynchronously (a custom workout's rows load after this
  // hook first mounts with an empty array). Re-evaluate "finished" whenever
  // the step count changes, but only before the timer has actually started —
  // once it's ticking, a prop change should never un-finish a real session.
  useEffect(() => {
    setState((prev) => {
      if (prev.elapsedSeconds > 0) return prev;
      const empty = steps.length === 0;
      if (prev.isFinished === empty) return prev;
      return { ...prev, isFinished: empty };
    });
  }, [steps.length]);

  useEffect(() => {
    if (state.isPaused || state.isFinished) return;
    const interval = setInterval(() => {
      setState((prev) => {
        if (prev.isPaused || prev.isFinished) return prev;
        const nextSecondsIntoStep = prev.secondsIntoStep + 1;
        const currentStepSeconds = steps[prev.stepIndex].minutes * 60;

        if (nextSecondsIntoStep >= currentStepSeconds) {
          const nextIndex = prev.stepIndex + 1;
          if (nextIndex >= steps.length) {
            return { ...prev, elapsedSeconds: prev.elapsedSeconds + 1, isFinished: true };
          }
          return {
            stepIndex: nextIndex,
            secondsIntoStep: 0,
            elapsedSeconds: prev.elapsedSeconds + 1,
            isPaused: false,
            isFinished: false,
            stoppedEarly: false,
          };
        }
        return {
          ...prev,
          secondsIntoStep: nextSecondsIntoStep,
          elapsedSeconds: prev.elapsedSeconds + 1,
        };
      });
    }, 1000 / timeScale);
    return () => clearInterval(interval);
  }, [state.isPaused, state.isFinished, steps, timeScale]);

  useEffect(() => {
    if (state.stepIndex !== lastStepIndexRef.current) {
      lastStepIndexRef.current = state.stepIndex;
      setStepChangedTo(state.stepIndex);
    }
  }, [state.stepIndex]);

  function togglePause() {
    setState((prev) => ({ ...prev, isPaused: !prev.isPaused }));
  }

  function setPaused(paused: boolean) {
    setState((prev) => (prev.isPaused === paused ? prev : { ...prev, isPaused: paused }));
  }

  function stopNow() {
    setState((prev) => (prev.isFinished ? prev : { ...prev, isFinished: true, stoppedEarly: true }));
  }

  return { state, togglePause, setPaused, stopNow, stepChangedTo, clearStepChanged: () => setStepChangedTo(null) };
}
