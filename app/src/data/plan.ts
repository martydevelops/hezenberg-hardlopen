// Plan content: the "Start Running" 0-to-60-minutes schedule (16 weeks, 3 trainings a
// week) as supplied by the app owner (Start-Running-schema-overzicht.pdf). Every
// training gets a 5 minute walking warm-up and cool-down around the tabled blocks.
export type StepKind = "walk" | "run";

export interface PlanStep {
  kind: StepKind;
  minutes: number;
}

export interface Training {
  id: string; // e.g. "l1-w1-d1" (week counts within the level)
  levelId: string;
  week: number; // week within the level, 1-4
  overallWeek: number; // week within the whole schedule, 1-16
  day: number;
  title: string;
  steps: PlanStep[];
}

export interface Level {
  id: string;
  index: number;
  title: string;
  goalLabel: string;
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
    goalLabel: "Doel: 20 minuten hardlopen in totaal, langste blok 7 minuten",
    weeks: 4,
    daysPerWeek: 3,
  },
  {
    id: "l2",
    index: 2,
    title: "Niveau 2 — Langer volhouden",
    goalLabel: "Doel: 30 minuten hardlopen in totaal, langste blok 20 minuten",
    weeks: 4,
    daysPerWeek: 3,
  },
  {
    id: "l3",
    index: 3,
    title: "Niveau 3 — Ritme vinden",
    goalLabel: "Doel: 40 minuten achter elkaar hardlopen",
    weeks: 4,
    daysPerWeek: 3,
  },
  {
    id: "l4",
    index: 4,
    title: "Niveau 4 — Vol vertrouwen",
    goalLabel: "Doel: 60 minuten achter elkaar hardlopen",
    weeks: 4,
    daysPerWeek: 3,
  },
];

// Notation as in the schedule: "4 (1) 5" = run 4, walk 1, run 5; a lone "30" = run 30.
// Per week: [training 1, training 2, training 3].
const SCHEDULE: Array<Array<[string, string, string]>> = [
  // Niveau 1
  [
    ["1 (1) 1 (1) 1 (1) 1 (1) 1 (1) 1", "1 (1) 1 (1) 1 (1) 1 (1) 1 (1) 1 (1) 1", "1 (1) 1 (1) 1 (1) 1 (1) 1 (1) 1 (1) 1 (1) 1"],
    ["1 (1) 1 (1) 2 (1) 2 (2) 2 (2) 1 (1) 1", "1 (1) 2 (1) 2 (1) 2 (2) 2 (2) 2 (1) 1", "1 (1) 2 (1) 2 (1) 3 (2) 3 (2) 2 (1) 1"],
    ["2 (1) 2 (1) 3 (2) 4 (2) 3 (2) 2", "2 (1) 2 (1) 3 (2) 4 (2) 4 (1) 2", "2 (1) 4 (1) 5 (2) 4 (2) 3"],
    ["4 (1) 5 (2) 5 (2) 5", "4 (1) 5 (1) 6 (2) 5", "4 (1) 5 (1) 7 (2) 5"],
  ],
  // Niveau 2
  [
    ["4 (1) 6 (2) 8 (2) 4", "4 (1) 6 (2) 9 (2) 4", "4 (1) 6 (2) 10 (2) 4"],
    ["3 (1) 7 (2) 11 (2) 4", "3 (1) 7 (2) 12 (2) 4", "3 (1) 7 (2) 13 (2) 4"],
    ["6 (2) 14 (2) 8", "6 (2) 15 (2) 8", "6 (2) 16 (2) 8"],
    ["6 (2) 17 (2) 7", "6 (2) 18 (2) 6", "10 (3) 20"],
  ],
  // Niveau 3
  [
    ["8 (3) 22", "6 (2) 24", "4 (2) 26"],
    ["2 (2) 28", "30", "32"],
    ["34", "36", "37"],
    ["38", "39", "40"],
  ],
  // Niveau 4
  [
    ["42", "44", "46"],
    ["48", "50", "52"],
    ["54", "56", "57"],
    ["58", "59", "60"],
  ],
];

export function parseSchedule(text: string): PlanStep[] {
  const out: PlanStep[] = [{ kind: "walk", minutes: 5 }]; // warm-up
  for (const token of text.match(/\(\d+\)|\d+/g) ?? []) {
    if (token.startsWith("(")) out.push({ kind: "walk", minutes: parseInt(token.slice(1), 10) });
    else out.push({ kind: "run", minutes: parseInt(token, 10) });
  }
  out.push({ kind: "walk", minutes: 5 }); // cool-down
  return out;
}

export const trainings: Training[] = levels.flatMap((level) =>
  Array.from({ length: level.weeks }, (_, weekIdx) => weekIdx + 1).flatMap((week) =>
    Array.from({ length: level.daysPerWeek }, (_, dayIdx) => dayIdx + 1).map((day) => {
      const overallWeek = (level.index - 1) * level.weeks + week;
      const steps = parseSchedule(SCHEDULE[level.index - 1][week - 1][day - 1]);
      return {
        id: `${level.id}-w${week}-d${day}`,
        levelId: level.id,
        week,
        overallWeek,
        day,
        title: `Week ${overallWeek}, training ${day}`,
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
