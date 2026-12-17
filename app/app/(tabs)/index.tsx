// S01/S02 merged — "Trainingen": choose a level, see its goal and progress.
// Every level is reachable from first launch; there is no "Activeren" paywall
// gate (see replica/recon.md "Out of scope").
import { useCallback, useState } from "react";
import { Pressable, ScrollView, View, Text, ActivityIndicator } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Settings, Zap } from "lucide-react-native";
import { AppBar } from "../../src/components/AppBar";
import { LevelCard } from "../../src/components/LevelCard";
import { levels, getTrainingsForLevel } from "../../src/data/plan";
import { getSessionHistory, getSkippedTrainings } from "../../src/data/repo";
import { daysSinceLastRun } from "../../src/lib/schedule";

export default function TrainingenScreen() {
  const router = useRouter();
  const [doneByLevel, setDoneByLevel] = useState<Record<string, number> | null>(null);
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [gapDays, setGapDays] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  if (loadError) throw loadError; // shown by the ErrorBoundary in _layout

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.all([getSessionHistory(500), getSkippedTrainings()]).then(([sessions, sk]) => {
        if (cancelled) return;
        setSkipped(sk);
        setGapDays(daysSinceLastRun(sessions));
        const done: Record<string, number> = {};
        for (const s of sessions) {
          if (!s.endedAt || !s.trainingRef || s.completed === false) continue;
          done[s.trainingRef] = (done[s.trainingRef] ?? 0) + 1;
        }
        setDoneByLevel(done);
      }).catch((e) => {
        if (!cancelled) setLoadError(e instanceof Error ? e : new Error(String(e)));
      });
      return () => {
        cancelled = true;
      };
    }, [])
  );

  return (
    <View className="flex-1 bg-bg">
      <AppBar
        title="Hezenberg Hardlopen"
        subtitle="Trainingen"
        trailing={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Instellingen"
            onPress={() => router.push("/settings")}
            className="p-2 -mr-2"
          >
            <Settings color="#ffffff" size={22} />
          </Pressable>
        }
      />
      {doneByLevel === null ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#00873a" />
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 24 }}>
          {gapDays !== null && gapDays > 7 ? (
            <View className="bg-surface border border-border rounded-xl p-4 mb-4">
              <Text className="text-text text-base font-medium mb-1">Welkom terug</Text>
              <Text className="text-muted text-sm mb-3">
                Je laatste training was {gapDays} dagen geleden. Herhaal gerust de vorige training of een week
                eerder, zodat je rustig weer opbouwt.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/schema")}
                className="self-start"
              >
                <Text className="text-accent font-semibold text-base">Bekijk je schema</Text>
              </Pressable>
            </View>
          ) : null}
          {levels.map((level) => {
            const trainingsInLevel = getTrainingsForLevel(level.id);
            const doneCount = trainingsInLevel.filter((t) => doneByLevel[t.id]).length;
            const target =
              trainingsInLevel.find((t) => !doneByLevel[t.id] && !skipped.has(t.id)) ??
              trainingsInLevel.find((t) => !doneByLevel[t.id]) ??
              trainingsInLevel[0];
            return (
              <LevelCard
                key={level.id}
                level={level}
                doneCount={doneCount}
                totalCount={trainingsInLevel.length}
                doneFlags={trainingsInLevel.map((t) => Boolean(doneByLevel[t.id]))}
                onPress={() => router.push(`/training/${target.id}`)}
                onPressTraining={(i) => router.push(`/training/${trainingsInLevel[i].id}`)}
              />
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/schema")}
            className="items-center py-2"
          >
            <Text className="text-accent font-semibold text-base">Bekijk het hele schema</Text>
          </Pressable>
          <Text className="text-muted text-sm text-center mt-2 mb-4">
            Elk niveau staat open — ga op je eigen tempo, er is geen slot.
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Vrij lopen zonder trainingsplan starten"
            onPress={() => router.push("/workout/freestyle")}
            className="flex-row items-center justify-center gap-2 bg-surface border border-border rounded-xl py-4 mb-2"
          >
            <Zap color="#00873a" size={20} />
            <Text className="text-text font-semibold text-base">Vrij lopen</Text>
          </Pressable>
          <Text className="text-muted text-xs text-center">
            Hardlopen zonder vast schema — timer en route lopen gewoon mee.
          </Text>
        </ScrollView>
      )}
    </View>
  );
}
