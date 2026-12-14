// Cadence metronome: a short click on every beat, as a looping sound so the timing comes
// from the audio engine instead of JS timers. The loop is 8 beats long, generated at
// runtime for the chosen BPM and cached as a WAV file.
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";

const SAMPLE_RATE = 22050;
const BEATS = 8;
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function buildMetronomeWav(bpm: number): Uint8Array {
  const perBeat = Math.round((SAMPLE_RATE * 60) / bpm);
  const n = perBeat * BEATS;
  const out = new Uint8Array(44 + n * 2);
  const view = new DataView(out.buffer);
  const w = (o: number, s: string) => [...s].forEach((c, i) => (out[o + i] = c.charCodeAt(0)));
  w(0, "RIFF");
  view.setUint32(4, 36 + n * 2, true);
  w(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  w(36, "data");
  view.setUint32(40, n * 2, true);
  const clickLen = Math.round(SAMPLE_RATE * 0.035);
  for (let b = 0; b < BEATS; b++) {
    for (let i = 0; i < clickLen; i++) {
      const env = Math.exp((-6 * i) / clickLen);
      const v = Math.sin((2 * Math.PI * 1500 * i) / SAMPLE_RATE) * env * 0.85;
      view.setInt16(44 + (b * perBeat + i) * 2, Math.round(v * 32767), true);
    }
  }
  return out;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < bytes.length ? B64[((b & 15) << 2) | (c >> 6)] : "=";
    out += i + 2 < bytes.length ? B64[c & 63] : "=";
  }
  return out;
}

export interface Metronome {
  play: () => Promise<void>;
  pause: () => Promise<void>;
  unload: () => Promise<void>;
}

export async function createMetronome(bpm: number, volume: number): Promise<Metronome> {
  const uri = `${FileSystem.cacheDirectory}metronome-${bpm}.wav`;
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) {
    await FileSystem.writeAsStringAsync(uri, bytesToBase64(buildMetronomeWav(bpm)), {
      encoding: FileSystem.EncodingType.Base64,
    });
  }
  await Audio.setAudioModeAsync({
    playsInSilentModeIOS: true,
    staysActiveInBackground: true,
    shouldDuckAndroid: false,
  });
  const { sound } = await Audio.Sound.createAsync(
    { uri },
    { isLooping: true, volume: Math.min(1, Math.max(0.2, volume)), shouldPlay: false }
  );
  return {
    play: async () => void (await sound.playAsync().catch(() => {})),
    pause: async () => void (await sound.pauseAsync().catch(() => {})),
    unload: async () => void (await sound.unloadAsync().catch(() => {})),
  };
}
