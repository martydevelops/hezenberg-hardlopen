// The only "backend" this app has: an on-device, encrypted SQLite database.
// The SQLCipher key never touches disk unencrypted — it lives in the platform
// Keychain/Keystore via expo-secure-store, generated once per install and never
// transmitted anywhere. Losing the device means losing the data; that is the
// deliberate trade-off for "no server holds anything about any client" (see
// replica/architecture.md, "the one exception: Strava token relay").
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import { open } from "@op-engineering/op-sqlite";
import { drizzle } from "drizzle-orm/op-sqlite";
import * as schema from "./schema";

const DB_NAME = "hezenberg.db";
const KEY_STORAGE_KEY = "hezenberg_db_key_v1";

async function getOrCreateEncryptionKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(KEY_STORAGE_KEY);
  if (existing) return existing;

  const bytes = await Crypto.getRandomBytesAsync(32);
  const key = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  // SecureStore uses Keychain on iOS and Keystore-backed EncryptedSharedPreferences
  // on Android — both already encrypt at rest, independent of SQLCipher.
  await SecureStore.setItemAsync(KEY_STORAGE_KEY, key, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return key;
}

let dbInstance: ReturnType<typeof drizzle> | null = null;
let rawPromise: Promise<ReturnType<typeof open>> | null = null;

// One shared connection for the whole app. Opening the same SQLCipher file twice
// (once for migrations, once for queries) made async queries hang.
function getRaw() {
  if (!rawPromise) {
    rawPromise = getOrCreateEncryptionKey().then((encryptionKey) =>
      open({ name: DB_NAME, encryptionKey })
    );
  }
  return rawPromise;
}

export async function getDb() {
  if (dbInstance) return dbInstance;
  const opsqlite = await getRaw();
  // drizzle-orm 0.36 targets the op-sqlite 8.x client API (sync execute, executeAsync,
  // executeRawAsync). op-sqlite 9.3 made execute() async and renamed the others, so
  // without this shim every select rejected with "executeRawAsync is not a function".
  const client = {
    execute: () => {
      throw new Error("sync execute is not supported by op-sqlite 9.x");
    },
    executeAsync: (q: string, p?: any[]) => opsqlite.execute(q, p),
    executeRawAsync: (q: string, p?: any[]) => opsqlite.executeRaw(q, p),
  };
  dbInstance = drizzle(client as any, { schema });
  return dbInstance;
}

// Call once at app start (see app/_layout.tsx). Creates tables if this is a
// fresh install and makes sure the settings singleton row exists. Real
// migrations should move to drizzle-kit generated SQL once the schema is no
// longer changing weekly; for the vertical slice this inline DDL is enough
// and matches replica/schema.sql exactly.
export async function runMigrations() {
  const opsqlite = await getRaw();

  await opsqlite.execute("PRAGMA journal_mode = WAL;");
  await opsqlite.execute("PRAGMA foreign_keys = ON;");

  await opsqlite.execute(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      training_ref TEXT,
      custom_workout_id TEXT,
      is_freestyle INTEGER NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      distance_m REAL,
      steps_count INTEGER,
      calories INTEGER,
      avg_speed_mps REAL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      CHECK (ended_at IS NULL OR ended_at >= started_at)
    );
  `);

  await opsqlite.execute(`
    CREATE TABLE IF NOT EXISTS route_points (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      seq INTEGER NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      elevation_m REAL,
      recorded_at TEXT NOT NULL
    );
  `);
  await opsqlite.execute(
    "CREATE UNIQUE INDEX IF NOT EXISTS route_points_session_seq ON route_points(session_id, seq);"
  );

  // Run/walk intervals as actually performed — powers per-interval pace and personal records,
  // the local replacement for the Strava upload this app no longer has.
  await opsqlite.execute(`
    CREATE TABLE IF NOT EXISTS session_steps (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      seq INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('run','walk')),
      started_at TEXT NOT NULL,
      ended_at TEXT,
      distance_m REAL
    );
  `);
  await opsqlite.execute(
    "CREATE UNIQUE INDEX IF NOT EXISTS session_steps_session_seq ON session_steps(session_id, seq);"
  );

  await opsqlite.execute(`
    CREATE TABLE IF NOT EXISTS custom_workouts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
  `);

  await opsqlite.execute(`
    CREATE TABLE IF NOT EXISTS custom_workout_steps (
      id TEXT PRIMARY KEY,
      custom_workout_id TEXT NOT NULL REFERENCES custom_workouts(id) ON DELETE CASCADE,
      seq INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('run','walk')),
      minutes INTEGER NOT NULL CHECK (minutes > 0)
    );
  `);
  await opsqlite.execute(
    "CREATE UNIQUE INDEX IF NOT EXISTS custom_workout_steps_workout_seq ON custom_workout_steps(custom_workout_id, seq);"
  );

  await opsqlite.execute(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      beep_volume REAL NOT NULL DEFAULT 0.8,
      voice_on INTEGER NOT NULL DEFAULT 1,
      language TEXT NOT NULL DEFAULT 'nl',
      reminders_enabled INTEGER NOT NULL DEFAULT 0,
      reminder_time TEXT,
      weight_kg REAL
    );
  `);
  await opsqlite.execute(`
    CREATE TABLE IF NOT EXISTS skipped_trainings (
      training_ref TEXT PRIMARY KEY,
      skipped_at TEXT NOT NULL
    );
  `);

  // Columns added after the first release: add them to databases that predate them.
  async function addColumnIfMissing(table: string, column: string, ddl: string) {
    const cols = await opsqlite.execute(`PRAGMA table_info(${table});`);
    if (!(cols.rows ?? []).some((r: any) => r.name === column)) {
      await opsqlite.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl};`);
    }
  }
  await addColumnIfMissing("settings", "weight_kg", "REAL");
  await addColumnIfMissing("settings", "metronome_on", "INTEGER NOT NULL DEFAULT 0");
  await addColumnIfMissing("settings", "cadence_bpm", "INTEGER NOT NULL DEFAULT 170");
  await addColumnIfMissing("settings", "auto_pause", "INTEGER NOT NULL DEFAULT 0");
  await addColumnIfMissing("settings", "theme", "TEXT NOT NULL DEFAULT 'system'");
  await addColumnIfMissing("settings", "training_days", "TEXT NOT NULL DEFAULT '1,3,6'");
  await addColumnIfMissing("settings", "auto_backup_uri", "TEXT");
  await addColumnIfMissing("settings", "test_mode", "INTEGER NOT NULL DEFAULT 0");
  await addColumnIfMissing("sessions", "completed", "INTEGER NOT NULL DEFAULT 1");
  await addColumnIfMissing("sessions", "feeling", "INTEGER");
  await addColumnIfMissing("sessions", "note", "TEXT");
  await opsqlite.execute("INSERT OR IGNORE INTO settings (id) VALUES (1);");
}
