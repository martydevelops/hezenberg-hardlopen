// Audible cues: a short beep at every run/walk change, at the volume chosen in
// Settings (0 = off). Voice cues are separate (expo-speech) and have their own toggle.
import { Audio } from "expo-av";

let modeSet = false;

export async function playBeep(volume: number) {
  if (!(volume > 0)) return;
  try {
    if (!modeSet) {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
      modeSet = true;
    }
    const { sound } = await Audio.Sound.createAsync(require("../../assets/beep.wav"), {
      volume: Math.min(1, Math.max(0, volume)),
      shouldPlay: true,
    });
    sound.setOnPlaybackStatusUpdate((s) => {
      if (s.isLoaded && s.didJustFinish) sound.unloadAsync();
    });
  } catch (e) {
    console.warn("beep failed", e);
  }
}
