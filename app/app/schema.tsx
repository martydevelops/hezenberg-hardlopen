// Whole 16-week schedule at a glance: done, skipped, next. Tap a training to open it.
import { useCallback, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Check, SkipForward } from "lucide-react-native";
import { AppBar } from "../src/components/AppBar";
import { levels, trainings } from "../src/data/plan";
import { getSessionHistory, getSkippedTrainings } from "../src/data/repo";
import { doneSet, nextTraining } from "../src/lib/schedule";

export default function SchemaScreen() {
  const router = useRouter();
  const [done, setDone] = useState<Set<string> | null>(null);
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [error, setError] = useState<Error | null>(null);
  if (error) throw error;

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.all([getSessionHistory(1000), getSkippedTrainings()])
        .then(([sessions, sk]) => {
          if (cancelled) return;
          setDone(doneSet(sessions));
          setSkipped(sk);
        })
        .catch((e) => !cancelled && setError(e instanceof Error ? e : new Error(String(e))));
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const next = done ? nextTraining(done, skipped) : null;

  return (
    <View className="flex-1 bg-bg">
      <AppBar title="Schema" subtitle="16 weken, 0 tot 60 minuten" onBack={() => router.back()} />
      {done === null ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#00873a" />
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 32 }}>
          {levels.map((level) => (
            <View key={level.id} className="mb-5">
              <Text className="text-text text-lg font-medium mb-2">{level.title}</Text>
              {Array.from({ length: level.weeks }, (_, w) => {
                const inWeek = trainings.filter((t) => t.levelId === level.id && t.week === w + 1);
                if (!inWeek.length) return null;
                return (
                  <View key={w} className="bg-surface rounded-2xl p-3 mb-2">
                    <Text className="text-muted text-sm mb-2">Week {inWeek[0].overallWeek}</Text>
                    <View className="flex-row gap-2">
                      {inWeek.map((t, i) => {
                        const isDone = done.has(t.id);
                        const isSkipped = skipped.has(t.id);
                        const isNext = next?.id === t.id;
                        return (
                          <Pressable
                            key={t.id}
                            accessibilityRole="button"
                            accessibilityLabel={`Week ${t.overallWeek}, training ${i + 1}${
                              isDone ? ", gedaan" : isSkipped ? ", overgeslagen" : isNext ? ", volgende" : ""
                            }`}
                            onPress={() => router.push(`/training/${t.id}`)}
                            className={`flex-1 h-12 rounded-xl items-center justify-center flex-row gap-1 ${
                              isDone
                                ? "bg-accent"
                                : isNext
                                ? "border-2 border-accent bg-bg"
                                : "border border-border bg-bg"
                            }`}
                          >
                            {isDone ? (
                              <Check color="#ffffff" size={16} />
                            ) : isSkipped ? (
                              <SkipForward color="#6b7280" size={16} />
                            ) : null}
                            <Text
                              className={`text-base ${
                                isDone ? "text-on-accent font-medium" : isSkipped ? "text-muted" : "text-text"
                              }`}
                            >
                              {i + 1}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
          <Text className="text-muted text-xs text-center">
            Groen is gedaan, doorgestreept pijltje is overgeslagen, de omrande training is de volgende.
          </Text>
        </ScrollView>
      )}
    </View>
  );
}
