// S09 — "Schema" + "Meldingen" combined: one daily reminder time, with a
// toggle that requests notification permission and (de)schedules it.
import { useEffect, useState } from "react";
import { View, Text, TextInput, Alert } from "react-native";
import { useRouter } from "expo-router";
import { AppBar } from "../../src/components/AppBar";
import { SettingsRow } from "../../src/components/SettingsRow";
import { Button } from "../../src/components/Button";
import { getSettings, updateSettings } from "../../src/data/repo";
import { scheduleDailyReminder, cancelDailyReminder, ensureAndroidChannel } from "../../src/lib/reminders";

export default function RemindersScreen() {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  const [time, setTime] = useState("18:00");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    ensureAndroidChannel();
    getSettings().then((s) => {
      if (!s) return;
      setEnabled(s.remindersEnabled);
      setTime(s.reminderTime ?? "18:00");
    });
  }, []);

  async function onToggle(value: boolean) {
    setEnabled(value);
    if (value) {
      setSaving(true);
      const ok = await scheduleDailyReminder(time);
      setSaving(false);
      if (!ok) {
        setEnabled(false);
        Alert.alert(
          "Meldingen staan uit",
          "Geef deze app toestemming voor meldingen in je telefooninstellingen, of controleer de tijdnotatie (uu:mm)."
        );
        return;
      }
      await updateSettings({ remindersEnabled: true, reminderTime: time });
    } else {
      await cancelDailyReminder();
      await updateSettings({ remindersEnabled: false });
    }
  }

  async function onSaveTime() {
    setSaving(true);
    if (enabled) {
      const ok = await scheduleDailyReminder(time);
      if (!ok) {
        setSaving(false);
        Alert.alert("Ongeldige tijd", "Gebruik het formaat uu:mm, bijvoorbeeld 18:00.");
        return;
      }
    }
    await updateSettings({ reminderTime: time });
    setSaving(false);
    Alert.alert("Opgeslagen", enabled ? `Herinnering staat nu op ${time}.` : "Tijd opgeslagen.");
  }

  return (
    <View className="flex-1 bg-bg">
      <AppBar title="Schema en meldingen" onBack={() => router.back()} />
      <View className="flex-1 px-4 pt-4">
        <SettingsRow
          label="Herinnering aan"
          sublabel="Krijg een melding op je gekozen tijd"
          toggle={{ value: enabled, onChange: onToggle }}
        />

        <Text className="text-muted text-sm mt-6 mb-1">Tijdstip (uu:mm)</Text>
        <TextInput
          value={time}
          onChangeText={setTime}
          placeholder="18:00"
          placeholderTextColor="#9ca3af"
          keyboardType="numbers-and-punctuation"
          accessibilityLabel="Tijdstip van de dagelijkse herinnering"
          className="bg-surface border border-border rounded-xl px-4 h-12 text-text text-base mb-4"
        />
        <Button label="Tijd opslaan" variant="ghost" onPress={onSaveTime} loading={saving} />

        <Text className="text-muted text-xs mt-8">
          Eén vaste tijd, elke dag — geen los schema per trainingsdag. De melding komt alleen van je
          eigen telefoon; er wordt niets verstuurd of bijgehouden buiten dit toestel.
        </Text>
      </View>
    </View>
  );
}
