// S09 — Settings. Content deliberately differs from the original: no "Ik", no
// "Cloud", no "Abonnementen" (none of those exist here — see
// replica/design/components.md "Settings list row" note).
import { useEffect, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { AppBar } from "../../src/components/AppBar";
import { SettingsRow } from "../../src/components/SettingsRow";
import { getSettings, updateSettings, wipeAllData } from "../../src/data/repo";
import { cancelDailyReminder } from "../../src/lib/reminders";

export default function SettingsScreen() {
  const router = useRouter();
  const [voiceOn, setVoiceOn] = useState(true);

  useEffect(() => {
    getSettings().then((s) => s && setVoiceOn(s.voiceOn));
  }, []);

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
            await cancelDailyReminder();
            await wipeAllData();
            setVoiceOn(true);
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
        <SettingsRow label="Privacybeleid" onPress={() => router.push("/settings/privacy")} />
        <SettingsRow label="Verwijder mijn gegevens" destructive onPress={onDeleteData} />

        <Text className="text-muted text-xs text-center mt-8 mb-8">
          Alles op deze telefoon staat lokaal en versleuteld. Er is geen account en geen server.
        </Text>
      </ScrollView>
    </View>
  );
}
