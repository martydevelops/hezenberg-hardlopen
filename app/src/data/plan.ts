// Static, bundled plan content — written fresh for this clone, not copied from
// the original app (see replica/recon.md "Out of scope"). A gentle 4-level
// walk/run build-up, worded for GGZ Hezenberg's own clients: no pressure, no
// streaks-as-guilt, progress framed as "lukt dit", never "faalt dit".
export type StepKind = "walk" | "run";

export interface PlanStep {
  kind: StepKind;
  minutes: number;
}

export interface Training {
  id: string; // e.g. "l1-w1-d1"
  levelId: string;
  week: number;
  day: number;
  title: string;
  steps: PlanStep[];
}

export interface Level {
  id: string;
  index: number;
  title: string;
  goalLabel: string; // "Doel: 20 minuten hardlopen"
  weeks: number;
  daysPerWeek: number;
}

function totalRunMinutes(steps: PlanStep[]): number {
  return steps.filter((s) => s.kind === "run").reduce((sum, s) => sum + s.minutes, 0);
}

export const levels: Level[] = [
  {
    id: "l1",
    index: 1,
    title: "Niveau 1 — Op gang komen",
    goalLabel: "Doel: 8 minuten achter elkaar hardlopen",
    weeks: 4,
    daysPerWeek: 3,
  },
  {
    id: "l2",
    index: 2,
    title: "Niveau 2 — Langer volhouden",
    goalLabel: "Doel: 15 minuten achter elkaar hardlopen",
    weeks: 4,
    daysPerWeek: 3,
  },
  {
    id: "l3",
    index: 3,
    title: "Niveau 3 — Ritme vinden",
    goalLabel: "Doel: 25 minuten achter elkaar hardlopen",
    weeks: 4,
    daysPerWeek: 3,
  },
  {
    id: "l4",
    index: 4,
    title: "Niveau 4 — Vol vertrouwen",
    goalLabel: "Doel: 30 minuten achter elkaar hardlopen",
    weeks: 4,
    daysPerWeek: 3,
  },
];

function buildWalkRun(pattern: Array<["walk" | "run", number]>): PlanStep[] {
  return pattern.map(([kind, minutes]) => ({ kind, minutes }));
}

// Written out explicitly per week so the structure is easy to read and adjust,
// rather than generated — a plan a care team can sanity-check at a glance.
const level1: Record<number, PlanStep[]> = {
  1: buildWalkRun([
    ["walk", 5],
    ["run", 1],
    ["walk", 2],
    ["run", 1],
    ["walk", 2],
    ["run", 1],
    ["walk", 2],
    ["run", 1],
    ["walk", 5],
  ]),
  2: buildWalkRun([
    ["walk", 5],
    ["run", 2],
    ["walk", 2],
    ["run", 2],
    ["walk", 2],
    ["run", 2],
    ["walk", 5],
  ]),
  3: buildWalkRun([
    ["walk", 5],
    ["run", 3],
    ["walk", 2],
    ["run", 3],
    ["walk", 2],
    ["run", 3],
    ["walk", 5],
  ]),
  4: buildWalkRun([
    ["walk", 5],
    ["run", 5],
    ["walk", 3],
    ["run", 5],
    ["walk", 3],
    ["run", 5],
    ["walk", 5],
  ]),
};

const level2: Record<number, PlanStep[]> = {
  1: buildWalkRun([["walk", 5], ["run", 6], ["walk", 2], ["run", 6], ["walk", 5]]),
  2: buildWalkRun([["walk", 5], ["run", 8], ["walk", 2], ["run", 8], ["walk", 5]]),
  3: buildWalkRun([["walk", 5], ["run", 10], ["walk", 2], ["run", 8], ["walk", 5]]),
  4: buildWalkRun([["walk", 5], ["run", 15], ["walk", 5]]),
};

const level3: Record<number, PlanStep[]> = {
  1: buildWalkRun([["walk", 5], ["run", 15], ["walk", 2], ["run", 5], ["walk", 5]]),
  2: buildWalkRun([["walk", 5], ["run", 18], ["walk", 2], ["run", 5], ["walk", 5]]),
  3: buildWalkRun([["walk", 5], ["run", 20], ["walk", 5]]),
  4: buildWalkRun([["walk", 5], ["run", 25], ["walk", 5]]),
};

const level4: Record<number, PlanStep[]> = {
  1: buildWalkRun([["walk", 5], ["run", 25], ["walk", 5]]),
  2: buildWalkRun([["walk", 5], ["run", 27], ["walk", 5]]),
  3: buildWalkRun([["walk", 5], ["run", 28], ["walk", 5]]),
  4: buildWalkRun([["walk", 5], ["run", 30], ["walk", 5]]),
};

const weekMaps: Record<string, Record<number, PlanStep[]>> = {
  l1: level1,
  l2: level2,
  l3: level3,
  l4: level4,
};

export const trainings: Training[] = levels.flatMap((level) =>
  Array.from({ length: level.weeks }, (_, weekIdx) => weekIdx + 1).flatMap((week) =>
    Array.from({ length: level.daysPerWeek }, (_, dayIdx) => dayIdx + 1).map((day) => {
      const steps = weekMaps[level.id][week];
      return {
        id: `${level.id}-w${week}-d${day}`,
        levelId: level.id,
        week,
        day,
        title: `Week ${week}, dag ${day}`,
        steps,
      } satisfies Training;
    })
  )
);

export function getTrainingById(id: string): Training | undefined {
  return trainings.find((t) => t.id === id);
}

export function getTrainingsForLevel(levelId: string): Training[] {
  return trainings.filter((t) => t.levelId === levelId);
}

export function getLevelById(id: string): Level | undefined {
  return levels.find((l) => l.id === id);
}

export function totalMinutes(steps: PlanStep[]): number {
  return steps.reduce((sum, s) => sum + s.minutes, 0);
}

export { totalRunMinutes };
