// S07 builder — compose a custom workout from run/walk blocks and save it.
// Own layout, own copy: nothing here is borrowed from the original's
// "Creëer workout" screen beyond the idea of "pick blocks, pick minutes".
import { useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { Plus, Trash2 } from "lucide-react-native";
import { AppBar } from "../../src/components/AppBar";
import { Button } from "../../src/components/Button";
import { createCustomWorkout } from "../../src/data/repo";
import type { StepKind } from "../../src/data/plan";

interface DraftStep {
  kind: StepKind;
  minutes: string; // kept as text while editing, parsed on save
}

export default function CustomWorkoutBuilderScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [steps, setSteps] = useState<DraftStep[]>([
    { kind: "run", minutes: "5" },
    { kind: "walk", minutes: "2" },
  ]);
  const [saving, setSaving] = useState(false);

  function addStep(kind: StepKind) {
    setSteps((prev) => [...prev, { kind, minutes: kind === "run" ? "5" : "2" }]);
  }

  function removeStep(index: number) {
    setSteps((prev) => prev.filter((_, i) => i !== index));
  }

  function updateMinutes(index: number, value: string) {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, minutes: value } : s)));
  }

  function toggleKind(index: number) {
    setSteps((prev) =>
      prev.map((s, i) => (i === index ? { ...s, kind: s.kind === "run" ? "walk" : "run" } : s))
    );
  }

  async function handleSave() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert("Geef je workout een naam", "Bijvoorbeeld: \"Pyramide 20 min\".");
      return;
    }
    const parsed = steps
      .map((s) => ({ kind: s.kind, minutes: Math.round(Number(s.minutes)) }))
      .filter((s) => Number.isFinite(s.minutes) && s.minutes > 0);
    if (parsed.length === 0) {
      Alert.alert("Voeg minstens één blok toe", "Een workout heeft minimaal één loop- of wandelblok nodig.");
      return;
    }
    setSaving(true);
    try {
      await createCustomWorkout(trimmedName, parsed);
      router.back();
    } catch {
      Alert.alert("Opslaan is niet gelukt", "Probeer het nog eens.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View className="flex-1 bg-bg">
      <AppBar title="Workout maken" subtitle="Eigen loop- en wandelblokken" />
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 24 }}>
        <Text className="text-muted text-sm mb-1">Naam</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Bijv. Pyramide 20 min"
          placeholderTextColor="#9ca3af"
          accessibilityLabel="Naam van de workout"
          className="bg-surface border border-border rounded-xl px-4 h-12 text-text text-base mb-6"
        />

        <Text className="text-muted text-sm mb-2">Blokken</Text>
        {steps.map((step, index) => (
          <View
            key={index}
            className="flex-row items-center gap-3 bg-surface border border-border rounded-xl px-3 py-2 mb-2"
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Blok ${index + 1} wisselen naar ${
                step.kind === "run" ? "wandelen" : "hardlopen"
              }`}
              onPress={() => toggleKind(index)}
              className={`rounded-pill px-3 h-9 items-center justify-center ${
                step.kind === "run" ? "bg-accent" : "bg-border"
              }`}
            >
              <Text className={step.kind === "run" ? "text-on-accent text-sm font-semibold" : "text-text text-sm font-semibold"}>
                {step.kind === "run" ? "Hardlopen" : "Wandelen"}
              </Text>
            </Pressable>
            <TextInput
              value={step.minutes}
              onChangeText={(v) => updateMinutes(index, v)}
              keyboardType="number-pad"
              accessibilityLabel={`Duur van blok ${index + 1} in minuten`}
              className="w-16 h-9 text-center border border-border rounded-lg text-text text-base"
            />
            <Text className="text-muted text-sm">min</Text>
            <View className="flex-1" />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Blok ${index + 1} verwijderen`}
              onPress={() => removeStep(index)}
              className="p-2"
            >
              <Trash2 color="#b91c1c" size={18} />
            </Pressable>
          </View>
        ))}

        <View className="flex-row gap-3 mt-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Loopblok toevoegen"
            onPress={() => addStep("run")}
            className="flex-1 flex-row items-center justify-center gap-1 border border-border rounded-xl h-11"
          >
            <Plus color="#00873a" size={16} />
            <Text className="text-text text-sm font-medium">Hardlopen</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Wandelblok toevoegen"
            onPress={() => addStep("walk")}
            className="flex-1 flex-row items-center justify-center gap-1 border border-border rounded-xl h-11"
          >
            <Plus color="#7a8a1a" size={16} />
            <Text className="text-text text-sm font-medium">Wandelen</Text>
          </Pressable>
        </View>
      </ScrollView>
      <View className="px-4 pb-8 pt-2">
        <Button label="Workout opslaan" onPress={handleSave} loading={saving} />
      </View>
    </View>
  );
}
