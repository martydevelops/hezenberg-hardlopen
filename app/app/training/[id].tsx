// S03 — Training detail: routine list and start button.
import { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AppBar } from "../../src/components/AppBar";
import { Button } from "../../src/components/Button";
import { StepRow } from "../../src/components/StepRow";
import { ReachEstimateCard } from "../../src/components/ReachEstimateCard";
import { getTrainingById, getLevelById, totalMinutes, totalRunMinutes } from "../../src/data/plan";
import { computePersonalRecords } from "../../src/data/records";
import { getSkippedTrainings, skipTraining, unskipTraining } from "../../src/data/repo";

export default function TrainingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [personalPace, setPersonalPace] = useState<number | null>(null);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    getSkippedTrainings().then((s) => setSkipped(s.has(id))).catch(() => {});
  }, [id]);

  useEffect(() => {
    computePersonalRecords().then((r) => setPersonalPace(r.fastestPaceMinPerKm));
  }, []);

  const training = useMemo(() => getTrainingById(id), [id]);
  const level = training ? getLevelById(training.levelId) : undefined;

  if (!training || !level) {
    return (
      <View className="flex-1 bg-bg items-center justify-center px-6">
        <Text className="text-danger text-base text-center">
          Deze training kon niet worden gevonden.
        </Text>
        <Button label="Terug" variant="ghost" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-bg">
      <AppBar title={level.title} subtitle={training.title} onBack={() => router.back()} />
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 24 }}>
        <Text className="text-muted text-sm mb-1">{level.goalLabel}</Text>
        <View className="flex-row mb-4">
          <Text className="text-text text-base mr-4">
            Totaal {totalMinutes(training.steps)} min
          </Text>
          <Text className="text-text text-base">
            Waarvan hardlopen {totalRunMinutes(training.steps)} min
          </Text>
        </View>

        <View className="bg-surface rounded-2xl px-3 mb-6">
          {training.steps.map((step, i) => (
            <StepRow key={i} step={step} state="upcoming" />
          ))}
        </View>

        <ReachEstimateCard runMinutes={totalRunMinutes(training.steps)} paceMinPerKm={personalPace} />
      </ScrollView>
      <View className="px-4 pb-8 pt-2 bg-bg">
        <Button
          label={skipped ? "Toch weer meenemen in het schema" : "Deze training overslaan"}
          variant="ghost"
          onPress={async () => {
            if (skipped) await unskipTraining(training.id);
            else await skipTraining(training.id);
            setSkipped(!skipped);
          }}
        />
        <Button
          label="Start training"
          size="lg"
          onPress={() => router.push({ pathname: "/workout/active", params: { trainingId: training.id } })}
        />
      </View>
    </View>
  );
}
