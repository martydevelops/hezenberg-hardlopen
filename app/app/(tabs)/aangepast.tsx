// S07 — "Aangepast": custom workouts. List of saved workouts + a builder
// (own design, not the original's locked puzzle-piece card: unlocked for
// everyone, no paywall — see recon.md's "Out of scope").
import { useCallback, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Play, Trash2 } from "lucide-react-native";
import { AppBar } from "../../src/components/AppBar";
import { Button } from "../../src/components/Button";
import { getCustomWorkouts, getCustomWorkoutSteps, deleteCustomWorkout } from "../../src/data/repo";

interface WorkoutRow {
  id: string;
  name: string;
  totalMinutes: number;
  blockCount: number;
}

export default function AangepastScreen() {
  const router = useRouter();
  const [workouts, setWorkouts] = useState<WorkoutRow[] | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  if (loadError) throw loadError;

  const reload = useCallback(() => {
    getCustomWorkouts().then(async (rows) => {
      const withSteps = await Promise.all(
        rows.map(async (w) => {
          const steps = await getCustomWorkoutSteps(w.id);
          return {
            id: w.id,
            name: w.name,
            blockCount: steps.length,
            totalMinutes: steps.reduce((sum, s) => sum + s.minutes, 0),
          };
        })
      );
      setWorkouts(withSteps);
    }).catch((e) => setLoadError(e instanceof Error ? e : new Error(String(e))));
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  function confirmDelete(workout: WorkoutRow) {
    Alert.alert("Workout verwijderen?", `"${workout.name}" wordt definitief verwijderd.`, [
      { text: "Annuleren", style: "cancel" },
      {
        text: "Verwijderen",
        style: "destructive",
        onPress: () => deleteCustomWorkout(workout.id).then(reload),
      },
    ]);
  }

  return (
    <View className="flex-1 bg-bg">
      <AppBar title="Aangepaste workouts" subtitle="Jouw eigen loop- en wandelblokken" />
      {workouts === null ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#00873a" />
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 24 }}>
          {workouts.length === 0 ? (
            <View className="items-center py-10">
              <Text className="text-text text-base text-center mb-1">
                Nog geen eigen workouts.
              </Text>
              <Text className="text-muted text-sm text-center">
                Stel hieronder je eigen loop- en wandelblokken samen.
              </Text>
            </View>
          ) : (
            workouts.map((w) => (
              <View
                key={w.id}
                className="flex-row items-center bg-surface border border-border rounded-xl px-4 py-3 mb-2"
              >
                <View className="flex-1">
                  <Text className="text-text text-base font-medium">{w.name}</Text>
                  <Text className="text-muted text-xs mt-0.5">
                    {w.blockCount} {w.blockCount === 1 ? "blok" : "blokken"} · {w.totalMinutes} min
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${w.name} starten`}
                  onPress={() =>
                    router.push({ pathname: "/workout/active", params: { customWorkoutId: w.id } })
                  }
                  className="w-10 h-10 rounded-full bg-accent items-center justify-center mr-2"
                >
                  <Play color="#ffffff" size={18} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${w.name} verwijderen`}
                  onPress={() => confirmDelete(w)}
                  className="w-10 h-10 items-center justify-center"
                >
                  <Trash2 color="#b91c1c" size={18} />
                </Pressable>
              </View>
            ))
          )}
        </ScrollView>
      )}
      <View className="px-4 pb-8 pt-2">
        <Button
          label="Nieuwe workout maken"
          variant="ghost"
          onPress={() => router.push("/custom/builder")}
        />
      </View>
    </View>
  );
}
