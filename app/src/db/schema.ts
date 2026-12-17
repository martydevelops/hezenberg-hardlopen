// Drizzle schema, mirrors replica/schema.sql exactly. Keep both in sync.
// No users/accounts table, no owner_id columns, no RLS: one device = one client,
// protected by the OS sandbox + the SQLCipher key living in Keychain/Keystore (see src/db/client.ts).
import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, real, index, uniqueIndex } from "drizzle-orm/sqlite-core";

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  trainingRef: text("training_ref"),
  customWorkoutId: text("custom_workout_id"),
  isFreestyle: integer("is_freestyle", { mode: "boolean" }).notNull().default(false),
  startedAt: text("started_at").notNull(),
  endedAt: text("ended_at"),
  distanceM: real("distance_m"),
  stepsCount: integer("steps_count"),
  calories: integer("calories"),
  avgSpeedMps: real("avg_speed_mps"),
  completed: integer("completed", { mode: "boolean" }).notNull().default(true), // false = stopped before the end
  feeling: integer("feeling"), // 1-5 how it felt, optional
  note: text("note"),
  createdAt: text("created_at").notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
});

export const routePoints = sqliteTable(
  "route_points",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    lat: real("lat").notNull(),
    lng: real("lng").notNull(),
    elevationM: real("elevation_m"),
    recordedAt: text("recorded_at").notNull(),
  },
  (t) => ({
    bySession: uniqueIndex("route_points_session_seq").on(t.sessionId, t.seq),
  })
);

// Run/walk intervals as actually performed (not the plan's intended steps) — powers per-interval
// pace and personal records, the local replacement for what a Strava upload would have given.
export const sessionSteps = sqliteTable(
  "session_steps",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    kind: text("kind", { enum: ["run", "walk"] }).notNull(),
    startedAt: text("started_at").notNull(),
    endedAt: text("ended_at"),
    distanceM: real("distance_m"),
  },
  (t) => ({
    bySession: uniqueIndex("session_steps_session_seq").on(t.sessionId, t.seq),
  })
);

export const customWorkouts = sqliteTable("custom_workouts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: text("created_at").notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
});

export const customWorkoutSteps = sqliteTable(
  "custom_workout_steps",
  {
    id: text("id").primaryKey(),
    customWorkoutId: text("custom_workout_id")
      .notNull()
      .references(() => customWorkouts.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    kind: text("kind", { enum: ["run", "walk"] }).notNull(),
    minutes: integer("minutes").notNull(),
  },
  (t) => ({
    byWorkout: uniqueIndex("custom_workout_steps_workout_seq").on(t.customWorkoutId, t.seq),
  })
);

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey().default(1),
  beepVolume: real("beep_volume").notNull().default(0.8),
  voiceOn: integer("voice_on", { mode: "boolean" }).notNull().default(true),
  language: text("language").notNull().default("nl"),
  remindersEnabled: integer("reminders_enabled", { mode: "boolean" }).notNull().default(false),
  reminderTime: text("reminder_time"),
  // Needed for the calorie estimate; null until the user fills it in.
  weightKg: real("weight_kg"),
  metronomeOn: integer("metronome_on", { mode: "boolean" }).notNull().default(false),
  cadenceBpm: integer("cadence_bpm").notNull().default(170),
  autoPause: integer("auto_pause", { mode: "boolean" }).notNull().default(false),
  theme: text("theme").notNull().default("system"), // system | light | dark
  trainingDays: text("training_days").notNull().default("1,3,6"), // ISO weekdays, Mon=1..Sun=7
  autoBackupUri: text("auto_backup_uri"), // Android folder chosen by the user (SAF)
  testMode: integer("test_mode", { mode: "boolean" }).notNull().default(false),
});

// Trainings the user chose to skip; they count as "passed" for progress but not as done.
export const skippedTrainings = sqliteTable("skipped_trainings", {
  trainingRef: text("training_ref").primaryKey(),
  skippedAt: text("skipped_at").notNull(),
});
