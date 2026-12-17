// Data access layer. Every screen calls through here, never through the db
// client directly — so swapping in a smarter query later (or, per
// architecture.md, the real GPS/background-timer plumbing) changes no screen
// code. Function signatures are deliberately simple so a fake in-memory
// version could stand in during UI work, per replica-build's "vertical slice"
// guidance.
import * as Crypto from "expo-crypto";
import { eq, asc, desc, sql } from "drizzle-orm";
import { getDb } from "../db/client";
import {
  sessions,
  routePoints,
  sessionSteps,
  customWorkouts,
  customWorkoutSteps,
  settings as settingsTable,
  skippedTrainings,
} from "../db/schema";
import type { StepKind } from "./plan";

export interface FinishSessionInput {
  trainingRef?: string;
  isFreestyle?: boolean;
  startedAt: string; // ISO8601 UTC
  endedAt: string;
  distanceM?: number;
  stepsCount?: number;
  calories?: number;
  avgSpeedMps?: number;
  completed?: boolean; // false when stopped before the last block
  route?: Array<{ lat: number; lng: number; elevationM?: number; recordedAt: string }>;
}

export async function startSession(input: {
  trainingRef?: string;
  customWorkoutId?: string;
  isFreestyle?: boolean;
}): Promise<string> {
  const db = await getDb();
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();
  await db.insert(sessions).values({
    id,
    trainingRef: input.trainingRef,
    customWorkoutId: input.customWorkoutId,
    isFreestyle: input.isFreestyle ?? false,
    startedAt: now,
  });
  return id;
}

export async function finishSession(id: string, input: FinishSessionInput) {
  const db = await getDb();
  await db
    .update(sessions)
    .set({
      endedAt: input.endedAt,
      distanceM: input.distanceM,
      stepsCount: input.stepsCount,
      calories: input.calories,
      avgSpeedMps: input.avgSpeedMps,
      completed: input.completed ?? true,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(sessions.id, id));

  if (input.route?.length) {
    await db.insert(routePoints).values(
      input.route.map((p, i) => ({
        sessionId: id,
        seq: i,
        lat: p.lat,
        lng: p.lng,
        elevationM: p.elevationM,
        recordedAt: p.recordedAt,
      }))
    );
  }
}

// Run/walk intervals as actually performed — the local replacement for a
// Strava upload. Written live: start a step when it begins, close it when it
// ends or the session stops early, so an app kill loses at most the interval
// in progress, not the whole session's splits.
export async function startSessionStep(input: {
  sessionId: string;
  seq: number;
  kind: "run" | "walk";
  startedAt: string;
}): Promise<string> {
  const db = await getDb();
  const id = Crypto.randomUUID();
  await db.insert(sessionSteps).values({
    id,
    sessionId: input.sessionId,
    seq: input.seq,
    kind: input.kind,
    startedAt: input.startedAt,
  });
  return id;
}

export async function finishSessionStep(id: string, endedAt: string, distanceM: number) {
  const db = await getDb();
  await db.update(sessionSteps).set({ endedAt, distanceM }).where(eq(sessionSteps.id, id));
}

export async function getSessionSteps(sessionId: string) {
  const db = await getDb();
  return db
    .select()
    .from(sessionSteps)
    .where(eq(sessionSteps.sessionId, sessionId))
    .orderBy(asc(sessionSteps.seq));
}

export async function getSession(id: string) {
  const db = await getDb();
  const rows = await db.select().from(sessions).where(eq(sessions.id, id));
  return rows[0] ?? null;
}

// Incremental route write — called once per GPS fix while a workout is
// active, not just in a bulk insert at the end. This is what keeps the route
// safe if the app is killed mid-session (background tracking, low battery,
// OS memory pressure): at most the single in-flight point is lost, not the
// whole run. ignore-on-conflict guards against a duplicate delivery of the
// same seq (background task redelivery is possible on some OS versions).
export async function addRoutePoint(
  sessionId: string,
  seq: number,
  point: { lat: number; lng: number; elevationM?: number; recordedAt: string }
) {
  const db = await getDb();
  await db
    .insert(routePoints)
    .values({
      sessionId,
      seq,
      lat: point.lat,
      lng: point.lng,
      elevationM: point.elevationM,
      recordedAt: point.recordedAt,
    })
    .onConflictDoNothing();
}

export async function getRoutePoints(sessionId: string) {
  const db = await getDb();
  return db
    .select()
    .from(routePoints)
    .where(eq(routePoints.sessionId, sessionId))
    .orderBy(asc(routePoints.seq));
}

export async function getSessionHistory(limit = 50) {
  const db = await getDb();
  return db.select().from(sessions).orderBy(desc(sessions.startedAt)).limit(limit);
}

export async function getLifetimeTotals() {
  const db = await getDb();
  const rows = await db
    .select({
      totalDistanceM: sql<number>`coalesce(sum(${sessions.distanceM}), 0)`,
      totalCalories: sql<number>`coalesce(sum(${sessions.calories}), 0)`,
      totalSeconds: sql<number>`coalesce(sum(strftime('%s', ${sessions.endedAt}) - strftime('%s', ${sessions.startedAt})), 0)`,
      sessionCount: sql<number>`count(*)`,
    })
    .from(sessions)
    .where(sql`${sessions.endedAt} is not null`);
  return rows[0];
}

// Custom workouts (S07) — client-authored run/walk block sequences, the
// clone's own version of "Creëer workout". No paywall: every user can make
// as many as they like.
export async function createCustomWorkout(
  name: string,
  steps: Array<{ kind: StepKind; minutes: number }>
): Promise<string> {
  const db = await getDb();
  const id = Crypto.randomUUID();
  await db.insert(customWorkouts).values({ id, name });
  if (steps.length) {
    await db.insert(customWorkoutSteps).values(
      steps.map((s, seq) => ({
        id: Crypto.randomUUID(),
        customWorkoutId: id,
        seq,
        kind: s.kind,
        minutes: s.minutes,
      }))
    );
  }
  return id;
}

export async function deleteCustomWorkout(id: string) {
  const db = await getDb();
  await db.delete(customWorkouts).where(eq(customWorkouts.id, id));
}

export async function getCustomWorkouts() {
  const db = await getDb();
  return db.select().from(customWorkouts).orderBy(desc(customWorkouts.createdAt));
}

export async function getCustomWorkoutSteps(customWorkoutId: string) {
  const db = await getDb();
  return db
    .select()
    .from(customWorkoutSteps)
    .where(eq(customWorkoutSteps.customWorkoutId, customWorkoutId))
    .orderBy(asc(customWorkoutSteps.seq));
}

export async function getSettings() {
  const db = await getDb();
  const rows = await db.select().from(settingsTable).where(eq(settingsTable.id, 1));
  return rows[0];
}

export async function updateSettings(patch: Partial<typeof settingsTable.$inferInsert>) {
  const db = await getDb();
  await db.update(settingsTable).set(patch).where(eq(settingsTable.id, 1));
}

// "Verwijder mijn gegevens" (S09) — a real wipe, not just the confirmation
// dialog: every row of personal data, gone from the encrypted database.
// Children before parents, same order as backup restore. Settings are reset
// to their defaults rather than deleted outright, since row id=1 must always
// exist (the schema's own check constraint).
export async function wipeAllData() {
  const db = await getDb();
  await db.delete(routePoints);
  await db.delete(sessionSteps);
  await db.delete(customWorkoutSteps);
  await db.delete(sessions);
  await db.delete(customWorkouts);
  await db.delete(skippedTrainings);
  await db
    .update(settingsTable)
    .set({
      beepVolume: 0.8,
      voiceOn: true,
      language: "nl",
      remindersEnabled: false,
      reminderTime: null,
      weightKg: null,
      metronomeOn: false,
      cadenceBpm: 170,
      autoPause: false,
      theme: "system",
      trainingDays: "1,3,6",
      autoBackupUri: null,
      testMode: false,
    })
    .where(eq(settingsTable.id, 1));
}

// ---- Flexible schedule: skipped trainings ----

export async function getSkippedTrainings(): Promise<Set<string>> {
  const db = await getDb();
  const rows = await db.select().from(skippedTrainings);
  return new Set(rows.map((r) => r.trainingRef));
}

export async function skipTraining(trainingRef: string) {
  const db = await getDb();
  await db
    .insert(skippedTrainings)
    .values({ trainingRef, skippedAt: new Date().toISOString() })
    .onConflictDoNothing();
}

export async function unskipTraining(trainingRef: string) {
  const db = await getDb();
  await db.delete(skippedTrainings).where(eq(skippedTrainings.trainingRef, trainingRef));
}

// ---- How a session felt ----

export async function setSessionFeeling(id: string, feeling: number | null, note?: string | null) {
  const db = await getDb();
  await db
    .update(sessions)
    .set({ feeling, ...(note !== undefined ? { note } : {}), updatedAt: new Date().toISOString() })
    .where(eq(sessions.id, id));
}
