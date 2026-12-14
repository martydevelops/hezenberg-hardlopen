// S09 — Settings. Content deliberately differs from the original: no "Ik", no
// "Cloud", no "Abonnementen" (none of those exist here — see
// replica/design/components.md "Settings list row" note).
import { useEffect, useState } from "react";
import { Alert, Linking, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { AppBar } from "../../src/components/AppBar";
import { SettingsRow } from "../../src/components/SettingsRow";
import { getSettings, updateSettings, wipeAllData } from "../../src/data/repo";
import { cancelAllReminders } from "../../src/lib/reminders";
import { playBeep } from "../../src/lib/cues";
import { setThemePreference, type ThemePreference } from "../../src/lib/theme";

const BEEP_LEVELS = [
  { label: "Uit", value: 0 },
  { label: "25%", value: 0.25 },
  { label: "50%", value: 0.5 },
  { label: "75%", value: 0.75 },
  { label: "100%", value: 1 },
];

export default function SettingsScreen() {
  const router = useRouter();
  const [voiceOn, setVoiceOn] = useState(true);
  const [beepVolume, setBeepVolume] = useState(0.8);
  const [weightText, setWeightText] = useState("");
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [bpm, setBpm] = useState(170);
  const [autoPause, setAutoPause] = useState(false);
  const [testMode, setTestMode] = useState(false);
  const [theme, setTheme] = useState<ThemePreference>("system");

  useEffect(() => {
    getSettings().then((s) => {
      if (!s) return;
      setVoiceOn(s.voiceOn);
      setBeepVolume(s.beepVolume);
      setWeightText(s.weightKg ? String(s.weightKg).replace(".", ",") : "");
      setMetronomeOn(s.metronomeOn);
      setBpm(s.cadenceBpm);
      setAutoPause(s.autoPause);
      setTestMode(s.testMode);
      setTheme((s.theme as ThemePreference) ?? "system");
    });
  }, []);

  function onPickBeep(value: number) {
    setBeepVolume(value);
    updateSettings({ beepVolume: value });
    playBeep(value); // let the user hear the level they just picked
  }

  function saveWeight() {
    const n = parseFloat(weightText.replace(",", "."));
    if (!weightText.trim()) {
      updateSettings({ weightKg: null });
    } else if (n >= 30 && n <= 250) {
      updateSettings({ weightKg: Math.round(n * 10) / 10 });
    } else {
      Alert.alert("Gewicht", "Vul een gewicht in tussen 30 en 250 kg.");
    }
  }

  function onTheme(t: ThemePreference) {
    setTheme(t);
    setThemePreference(t);
    updateSettings({ theme: t });
  }

  function changeBpm(delta: number) {
    const next = Math.min(200, Math.max(140, bpm + delta));
    setBpm(next);
    updateSettings({ cadenceBpm: next });
  }

  function onToggleVoice(value: boolean) {
    setVoiceOn(value);
    updateSettings({ voiceOn: value });
  }

  function onDeleteData() {
    Alert.alert(
      "Alle gegevens verwijderen?",
      "Dit verwijdert je trainingsgeschiedenis, routes en eigen workouts van dit toestel. Dit kan niet ongedaan worden gemaakt.",
      [
        { text: "Annuleren", style: "cancel" },
        {
          text: "Verwijderen",
          style: "destructive",
          onPress: async () => {
            await cancelAllReminders();
            await wipeAllData();
            setVoiceOn(true);
            setBeepVolume(0.8);
            setWeightText("");
            Alert.alert("Verwijderd", "Al je gegevens op dit toestel zijn gewist.", [
              { text: "Oké", onPress: () => router.replace("/") },
            ]);
          },
        },
      ]
    );
  }

  return (
    <View className="flex-1 bg-bg">
      <AppBar title="Instellingen" onBack={() => router.back()} />
      <ScrollView className="flex-1 px-4 pt-2">
        <Text className="text-muted text-xs uppercase mt-4 mb-1">Training</Text>
        <SettingsRow
          label="Spraakfeedback"
          sublabel="Hoor wanneer je moet lopen of wandelen"
          toggle={{ value: voiceOn, onChange: onToggleVoice }}
        />
        <View className="py-4 border-b border-border px-1">
          <Text className="text-text text-base">Pieptoon</Text>
          <Text className="text-muted text-sm mb-3">Volume van het signaal bij elke wissel</Text>
          <View className="flex-row gap-2">
            {BEEP_LEVELS.map((l) => {
              const selected = Math.abs(beepVolume - l.value) < 0.13;
              return (
                <Pressable
                  key={l.label}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => onPickBeep(l.value)}
                  className={`flex-1 items-center py-2 rounded-full border ${
                    selected ? "bg-accent border-accent" : "bg-surface border-border"
                  }`}
                >
                  <Text className={selected ? "text-on-accent text-sm" : "text-text text-sm"}>
                    {l.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View className="flex-row items-center justify-between py-4 border-b border-border px-1">
          <View className="flex-1 pr-3">
            <Text className="text-text text-base">Gewicht</Text>
            <Text className="text-muted text-sm">Voor de caloriemeter (blijft op dit toestel)</Text>
          </View>
          <TextInput
            value={weightText}
            onChangeText={setWeightText}
            onBlur={saveWeight}
            keyboardType="decimal-pad"
            placeholder="kg"
            accessibilityLabel="Gewicht in kilogram"
            className="text-text text-base border border-border rounded-lg px-3 py-2 w-24 text-right"
          />
        </View>
        <SettingsRow
          label="Looptempo-metronoom"
          sublabel="Tik tijdens het hardlopen, voor een vaste pas (stappen per minuut)"
          toggle={{ value: metronomeOn, onChange: (v) => { setMetronomeOn(v); updateSettings({ metronomeOn: v }); } }}
        />
        {metronomeOn ? (
          <View className="flex-row items-center justify-between py-3 border-b border-border px-1">
            <Text className="text-text text-base">Tempo: {bpm} per minuut</Text>
            <View className="flex-row gap-2">
              <Pressable accessibilityRole="button" accessibilityLabel="Langzamer" onPress={() => changeBpm(-5)} className="w-11 h-11 rounded-full bg-surface border border-border items-center justify-center">
                <Text className="text-text text-lg">−</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Sneller" onPress={() => changeBpm(5)} className="w-11 h-11 rounded-full bg-surface border border-border items-center justify-center">
                <Text className="text-text text-lg">+</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
        <SettingsRow
          label="Automatisch pauzeren"
          sublabel="De timer stopt als je stilstaat (bijvoorbeeld bij een stoplicht) en gaat verder zodra je beweegt"
          toggle={{ value: autoPause, onChange: (v) => { setAutoPause(v); updateSettings({ autoPause: v }); } }}
        />

        <Text className="text-muted text-xs uppercase mt-6 mb-1">Weergave</Text>
        <View className="py-4 border-b border-border px-1">
          <Text className="text-text text-base mb-3">Thema</Text>
          <View className="flex-row gap-2">
            {([["system", "Systeem"], ["light", "Licht"], ["dark", "Donker"]] as const).map(([v, label]) => (
              <Pressable
                key={v}
                accessibilityRole="button"
                accessibilityState={{ selected: theme === v }}
                onPress={() => onTheme(v)}
                className={`flex-1 items-center py-2 rounded-full border ${theme === v ? "bg-accent border-accent" : "bg-surface border-border"}`}
              >
                <Text className={theme === v ? "text-on-accent text-sm" : "text-text text-sm"}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <SettingsRow
          label="Tekstgrootte"
          sublabel="De app volgt de lettergrootte van je telefoon. Open de scherminstellingen om die te wijzigen."
          onPress={() => Linking.sendIntent("android.settings.DISPLAY_SETTINGS").catch(() => Linking.openSettings())}
        />

        <Text className="text-muted text-xs uppercase mt-6 mb-1">Schema</Text>
        <SettingsRow
          label="Schema"
          sublabel="Herinneringen voor je trainingsdagen"
          onPress={() => router.push("/settings/reminders")}
        />
        <SettingsRow label="Meldingen" onPress={() => router.push("/settings/reminders")} />

        <Text className="text-muted text-xs uppercase mt-6 mb-1">Gegevens</Text>
        <SettingsRow
          label="Back-up maken of herstellen"
          sublabel="Versleuteld export- of importbestand"
          onPress={() => router.push("/settings/backup")}
        />
        <SettingsRow
          label="Testmodus"
          sublabel="Nagebootste GPS en een klok die 10 keer zo snel loopt, om een training thuis uit te proberen"
          toggle={{ value: testMode, onChange: (v) => { setTestMode(v); updateSettings({ testMode: v }); } }}
        />
        <SettingsRow label="Privacybeleid" onPress={() => router.push("/settings/privacy")} />
        <SettingsRow label="Verwijder mijn gegevens" destructive onPress={onDeleteData} />

        <Text className="text-muted text-xs text-center mt-8 mb-8">
          Alles op deze telefoon staat lokaal en versleuteld. Er is geen account en geen server.
        </Text>
      </ScrollView>
    </View>
  );
}
