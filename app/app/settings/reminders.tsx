// Schema en meldingen: choose training days and a time. Reminders are planted for the next
// three weeks and skip days you already ran. The schedule can also go to a calendar app (.ics).
import { useEffect, useState } from "react";
import { View, Text, TextInput, Alert, Pressable, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { AppBar } from "../../src/components/AppBar";
import { SettingsRow } from "../../src/components/SettingsRow";
import { Button } from "../../src/components/Button";
import { getSettings, updateSettings } from "../../src/data/repo";
import { rescheduleReminders, cancelAllReminders, ensureAndroidChannel, isValidTime } from "../../src/lib/reminders";
import { parseDays, suggestDays, WEEKDAY_LABELS } from "../../src/lib/schedule";
import { shareScheduleAsIcs } from "../../src/lib/ics";

export default function RemindersScreen() {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  const [time, setTime] = useState("18:00");
  const [days, setDays] = useState<number[]>([1, 3, 6]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    ensureAndroidChannel();
    getSettings().then((s) => {
      if (!s) return;
      setEnabled(s.remindersEnabled);
      setTime(s.reminderTime ?? "18:00");
      setDays(parseDays(s.trainingDays));
    });
  }, []);

  async function apply(next: { enabled: boolean; time: string; days: number[] }) {
    if (!isValidTime(next.time)) {
      Alert.alert("Ongeldige tijd", "Gebruik het formaat uu:mm, bijvoorbeeld 18:00.");
      return false;
    }
    setSaving(true);
    await updateSettings({
      remindersEnabled: next.enabled,
      reminderTime: next.time,
      trainingDays: next.days.join(","),
    });
    const ok = next.enabled ? await rescheduleReminders() : (await cancelAllReminders(), true);
    setSaving(false);
    if (!ok) {
      Alert.alert(
        "Meldingen staan uit",
        "Geef deze app toestemming voor meldingen in je telefooninstellingen, en kies minstens één dag."
      );
      return false;
    }
    return true;
  }

  async function onToggle(value: boolean) {
    setEnabled(value);
    if (!(await apply({ enabled: value, time, days }))) setEnabled(false);
  }

  async function toggleDay(d: number) {
    const next = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort((a, b) => a - b);
    setDays(next);
    await apply({ enabled, time, days: next });
  }

  async function onExport() {
    const ok = await shareScheduleAsIcs();
    if (!ok) Alert.alert("Niets te exporteren", "Kies minstens één trainingsdag, of je hebt het schema al afgerond.");
  }

  return (
    <View className="flex-1 bg-bg">
      <AppBar title="Schema en meldingen" onBack={() => router.back()} />
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 32 }}>
        <SettingsRow
          label="Herinnering aan"
          sublabel="Alleen op je trainingsdagen, en niet als je die dag al gelopen hebt"
          toggle={{ value: enabled, onChange: onToggle }}
        />

        <Text className="text-muted text-sm mt-6 mb-2">Trainingsdagen</Text>
        <View className="flex-row gap-2 mb-2">
          {WEEKDAY_LABELS.map((label, i) => {
            const d = i + 1;
            const on = days.includes(d);
            return (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${label}${on ? ", aan" : ", uit"}`}
                onPress={() => toggleDay(d)}
                className={`flex-1 h-11 rounded-xl items-center justify-center ${
                  on ? "bg-accent" : "bg-surface border border-border"
                }`}
              >
                <Text className={on ? "text-on-accent font-medium" : "text-text"}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        <View className="flex-row gap-4 mb-2">
          {[2, 3, 4].map((n) => (
            <Pressable
              key={n}
              accessibilityRole="button"
              onPress={() => {
                const next = suggestDays(n);
                setDays(next);
                apply({ enabled, time, days: next });
              }}
            >
              <Text className="text-accent text-sm">{n} dagen spreiden</Text>
            </Pressable>
          ))}
        </View>

        <Text className="text-muted text-sm mt-4 mb-1">Tijdstip (uu:mm)</Text>
        <TextInput
          value={time}
          onChangeText={setTime}
          placeholder="18:00"
          placeholderTextColor="#9ca3af"
          keyboardType="numbers-and-punctuation"
          accessibilityLabel="Tijdstip van de herinnering"
          className="bg-surface border border-border rounded-xl px-4 h-12 text-text text-base mb-3"
        />
        <Button
          label="Tijd opslaan"
          variant="ghost"
          loading={saving}
          onPress={async () => {
            if (await apply({ enabled, time, days })) Alert.alert("Opgeslagen", `Herinnering om ${time}.`);
          }}
        />

        <View className="h-px bg-border my-4" />
        <Button label="Schema naar mijn agenda (.ics)" variant="ghost" onPress={onExport} />

        <Text className="text-muted text-xs mt-6">
          De meldingen komen alleen van je eigen telefoon; er wordt niets verstuurd of bijgehouden buiten dit toestel.
        </Text>
      </ScrollView>
    </View>
  );
}
