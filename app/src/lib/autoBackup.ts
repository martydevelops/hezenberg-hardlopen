// Automatic backup to a folder the person picked (Android Storage Access Framework).
// The passphrase is kept in SecureStore (Android Keystore), the folder in settings.
import * as FileSystem from "expo-file-system";
import * as SecureStore from "expo-secure-store";
import { exportBackup } from "./backup";
import { getSettings, updateSettings } from "../data/repo";

const PASS_KEY = "autobackup_passphrase";
const FILE_NAME = "hezenberg-auto-backup.hzb";

export async function enableAutoBackup(passphrase: string): Promise<boolean> {
  const perm = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!perm.granted) return false;
  await SecureStore.setItemAsync(PASS_KEY, passphrase);
  await updateSettings({ autoBackupUri: perm.directoryUri });
  return true;
}

export async function disableAutoBackup() {
  await SecureStore.deleteItemAsync(PASS_KEY).catch(() => {});
  await updateSettings({ autoBackupUri: null });
}

/** Writes one fresh backup file into the chosen folder; replaces the previous one. Never throws. */
export async function runAutoBackup(): Promise<boolean> {
  try {
    const s = await getSettings();
    const dir = s?.autoBackupUri;
    if (!dir) return false;
    const pass = await SecureStore.getItemAsync(PASS_KEY);
    if (!pass) return false;

    const cacheUri = await exportBackup(pass);
    const content = await FileSystem.readAsStringAsync(cacheUri, { encoding: FileSystem.EncodingType.UTF8 });

    const existing = await FileSystem.StorageAccessFramework.readDirectoryAsync(dir);
    for (const uri of existing) {
      if (decodeURIComponent(uri).endsWith(FILE_NAME)) {
        await FileSystem.StorageAccessFramework.deleteAsync(uri, { idempotent: true }).catch(() => {});
      }
    }
    const target = await FileSystem.StorageAccessFramework.createFileAsync(dir, FILE_NAME, "application/octet-stream");
    await FileSystem.StorageAccessFramework.writeAsStringAsync(target, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    await FileSystem.deleteAsync(cacheUri, { idempotent: true }).catch(() => {});
    return true;
  } catch (e) {
    console.warn("auto-backup failed", e);
    return false;
  }
}
