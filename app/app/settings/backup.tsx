// S09 — Back-up maken / herstellen. Own encrypted export format (.hzb):
// AES-256 under a passphrase the person chooses, so the file is useless to
// anyone else, including us, without that passphrase.
import { useEffect, useState } from "react";
import { View, Text, TextInput, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { AppBar } from "../../src/components/AppBar";
import { Button } from "../../src/components/Button";
import { getSettings } from "../../src/data/repo";
import { enableAutoBackup, disableAutoBackup, runAutoBackup } from "../../src/lib/autoBackup";
import { exportBackup, shareBackupFile, importBackup, BackupDecryptError } from "../../src/lib/backup";

export default function BackupScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<"make" | "restore">("make");
  const [passphrase, setPassphrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [autoOn, setAutoOn] = useState(false);

  useEffect(() => {
    getSettings().then((s) => setAutoOn(Boolean(s?.autoBackupUri)));
  }, []);

  async function onAutoToggle() {
    if (autoOn) {
      await disableAutoBackup();
      setAutoOn(false);
      return;
    }
    if (passphrase.length < 6) {
      Alert.alert("Kies eerst een wachtwoord", "Vul hierboven een wachtwoord van minstens 6 tekens in, daarmee wordt elke back-up versleuteld.");
      return;
    }
    const ok = await enableAutoBackup(passphrase);
    if (!ok) return;
    setAutoOn(true);
    setBusy(true);
    const done = await runAutoBackup();
    setBusy(false);
    Alert.alert(done ? "Eerste back-up staat klaar" : "Back-up schrijven mislukte", done ? "Na elke training wordt hij ververst." : "Kies een andere map en probeer het opnieuw.");
  }

  async function handleExport() {
    if (passphrase.length < 6) {
      Alert.alert("Kies een langer wachtwoord", "Gebruik minstens 6 tekens.");
      return;
    }
    setBusy(true);
    try {
      const fileUri = await exportBackup(passphrase);
      await shareBackupFile(fileUri);
    } catch (e) {
      Alert.alert("Back-up maken is niet gelukt", e instanceof Error ? e.message : "Onbekende fout.");
    } finally {
      setBusy(false);
    }
  }

  async function handleImport() {
    if (!passphrase) {
      Alert.alert("Vul het wachtwoord van de back-up in");
      return;
    }
    const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (picked.canceled || !picked.assets?.[0]) return;

    Alert.alert(
      "Huidige gegevens overschrijven?",
      "Je huidige trainingen en workouts worden vervangen door de inhoud van deze back-up. Dit kan niet ongedaan worden gemaakt.",
      [
        { text: "Annuleren", style: "cancel" },
        {
          text: "Herstellen",
          style: "destructive",
          onPress: async () => {
            setBusy(true);
            try {
              await importBackup(picked.assets[0].uri, passphrase);
              Alert.alert("Hersteld", "Je gegevens zijn teruggezet.", [
                { text: "Oké", onPress: () => router.replace("/") },
              ]);
            } catch (e) {
              const message =
                e instanceof BackupDecryptError ? e.message : "Herstellen is niet gelukt.";
              Alert.alert("Mislukt", message);
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  }

  return (
    <View className="flex-1 bg-bg">
      <AppBar title="Back-up" onBack={() => router.back()} />
      <View className="flex-1 px-4 pt-4">
        <View className="flex-row bg-surface border border-border rounded-xl p-1 mb-6">
          <Button
            label="Maken"
            variant={mode === "make" ? "filled" : "ghost"}
            size="sm"
            onPress={() => setMode("make")}
          />
          <View className="w-2" />
          <Button
            label="Herstellen"
            variant={mode === "restore" ? "filled" : "ghost"}
            size="sm"
            onPress={() => setMode("restore")}
          />
        </View>

        <Text className="text-muted text-sm mb-1">
          {mode === "make" ? "Kies een wachtwoord voor deze back-up" : "Wachtwoord van de back-up"}
        </Text>
        <TextInput
          value={passphrase}
          onChangeText={setPassphrase}
          secureTextEntry
          placeholder="Wachtwoord"
          placeholderTextColor="#9ca3af"
          accessibilityLabel="Back-up wachtwoord"
          className="bg-surface border border-border rounded-xl px-4 h-12 text-text text-base mb-4"
        />

        {busy ? (
          <ActivityIndicator color="#00873a" />
        ) : mode === "make" ? (
          <Button label="Back-up maken en delen" onPress={handleExport} />
        ) : (
          <Button label="Bestand kiezen en herstellen" onPress={handleImport} />
        )}

        {mode === "make" ? (
          <View className="mt-6">
            <Button
              label={autoOn ? "Automatische back-up uitzetten" : "Automatisch back-uppen naar een map"}
              variant="ghost"
              onPress={onAutoToggle}
            />
            <Text className="text-muted text-xs mt-1">
              {autoOn
                ? "Na elke training komt er een nieuw versleuteld bestand in je gekozen map."
                : "Kies een map (bijvoorbeeld een gesynchroniseerde map van je cloud-app). Het wachtwoord wordt veilig op dit toestel bewaard."}
            </Text>
          </View>
        ) : null}

        <Text className="text-muted text-xs mt-6">
          {mode === "make"
            ? "Het bestand bevat al je trainingen, routes en eigen workouts, versleuteld met dit wachtwoord. Bewaar het wachtwoord goed — zonder dat wachtwoord is het bestand voor niemand te openen."
            : "Dit vervangt alles wat nu op dit toestel staat door de inhoud van het gekozen back-upbestand."}
        </Text>
      </View>
    </View>
  );
}
