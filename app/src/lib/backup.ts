// S09 — encrypted backup export/import. A user-chosen passphrase, not the
// device's own SQLCipher key, so a backup can be restored on a new phone.
// Salt and IV come from expo-crypto's CSPRNG (not crypto-js's own Math.random
// fallback, which is not cryptographically secure in this environment);
// crypto-js only does the AES block cipher itself, with an explicit key we
// derive via PBKDF2.
import * as Crypto from "expo-crypto";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import CryptoJS from "crypto-js";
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

const BACKUP_VERSION = 1;
const PBKDF2_ITERATIONS = 250_000;
const KEY_SIZE_WORDS = 8; // 256-bit key

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function deriveKey(passphrase: string, saltHex: string): Promise<CryptoJS.lib.WordArray> {
  const salt = CryptoJS.enc.Hex.parse(saltHex);
  return CryptoJS.PBKDF2(passphrase, salt, {
    keySize: KEY_SIZE_WORDS,
    iterations: PBKDF2_ITERATIONS,
    hasher: CryptoJS.algo.SHA256,
  });
}

interface BackupPayload {
  version: number;
  exportedAt: string;
  tables: {
    sessions: unknown[];
    routePoints: unknown[];
    sessionSteps: unknown[];
    customWorkouts: unknown[];
    customWorkoutSteps: unknown[];
    settings: unknown[];
    skippedTrainings?: unknown[]; // absent in backups made before the flexible schedule
  };
}

export async function exportBackup(passphrase: string): Promise<string> {
  const db = await getDb();
  const payload: BackupPayload = {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    tables: {
      sessions: await db.select().from(sessions),
      routePoints: await db.select().from(routePoints),
      sessionSteps: await db.select().from(sessionSteps),
      customWorkouts: await db.select().from(customWorkouts),
      customWorkoutSteps: await db.select().from(customWorkoutSteps),
      settings: await db.select().from(settingsTable),
      skippedTrainings: await db.select().from(skippedTrainings),
    },
  };

  const saltBytes = await Crypto.getRandomBytesAsync(16);
  const ivBytes = await Crypto.getRandomBytesAsync(16);
  const saltHex = bytesToHex(saltBytes);
  const ivHex = bytesToHex(ivBytes);
  const key = await deriveKey(passphrase, saltHex);
  const iv = CryptoJS.enc.Hex.parse(ivHex);

  const encrypted = CryptoJS.AES.encrypt(JSON.stringify(payload), key, {
    iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });

  const fileContents = JSON.stringify({
    format: "hezenberg-backup",
    version: BACKUP_VERSION,
    salt: saltHex,
    iv: ivHex,
    ciphertext: encrypted.toString(), // base64, CryptoJS default
  });

  const fileName = `hezenberg-backup-${new Date().toISOString().slice(0, 10)}.hzb`;
  const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(fileUri, fileContents, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return fileUri;
}

export async function shareBackupFile(fileUri: string) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Delen is niet beschikbaar op dit toestel.");
  }
  await Sharing.shareAsync(fileUri, { mimeType: "application/json", dialogTitle: "Back-up delen" });
}

export class BackupDecryptError extends Error {}

export async function importBackup(fileUri: string, passphrase: string): Promise<void> {
  const raw = await FileSystem.readAsStringAsync(fileUri, { encoding: FileSystem.EncodingType.UTF8 });
  let envelope: { format?: string; version?: number; salt?: string; iv?: string; ciphertext?: string };
  try {
    envelope = JSON.parse(raw);
  } catch {
    throw new BackupDecryptError("Dit is geen geldig back-upbestand.");
  }
  if (envelope.format !== "hezenberg-backup" || !envelope.salt || !envelope.iv || !envelope.ciphertext) {
    throw new BackupDecryptError("Dit is geen geldig back-upbestand.");
  }

  const key = await deriveKey(passphrase, envelope.salt);
  const iv = CryptoJS.enc.Hex.parse(envelope.iv);

  let plaintext: string;
  try {
    const decrypted = CryptoJS.AES.decrypt(envelope.ciphertext, key, {
      iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    plaintext = decrypted.toString(CryptoJS.enc.Utf8);
    if (!plaintext) throw new Error("empty");
  } catch {
    throw new BackupDecryptError("Verkeerd wachtwoord, of het bestand is beschadigd.");
  }

  let payload: BackupPayload;
  try {
    payload = JSON.parse(plaintext);
  } catch {
    throw new BackupDecryptError("Verkeerd wachtwoord, of het bestand is beschadigd.");
  }
  if (payload.version !== BACKUP_VERSION || !payload.tables) {
    throw new BackupDecryptError("Dit back-upbestand komt van een andere app-versie.");
  }

  const db = await getDb();
  // Children before parents, to respect the foreign keys while clearing.
  await db.delete(routePoints);
  await db.delete(sessionSteps);
  await db.delete(customWorkoutSteps);
  await db.delete(sessions);
  await db.delete(customWorkouts);
  await db.delete(settingsTable);
  await db.delete(skippedTrainings);

  const t = payload.tables;
  if (t.sessions.length) await db.insert(sessions).values(t.sessions as never[]);
  if (t.customWorkouts.length) await db.insert(customWorkouts).values(t.customWorkouts as never[]);
  if (t.routePoints.length) await db.insert(routePoints).values(t.routePoints as never[]);
  if (t.sessionSteps.length) await db.insert(sessionSteps).values(t.sessionSteps as never[]);
  if (t.customWorkoutSteps.length)
    await db.insert(customWorkoutSteps).values(t.customWorkoutSteps as never[]);
  if (t.settings.length) await db.insert(settingsTable).values(t.settings as never[]);
  if (t.skippedTrainings?.length)
    await db.insert(skippedTrainings).values(t.skippedTrainings as never[]);
}
