// S06 — "Statistieken": past sessions and lifetime totals, read straight from
// the local encrypted database. No "could not sync" error state is possible
// here by construction — there is nothing to sync with.
import { useCallback, useState } from "react";
import { ScrollView, View, Text, ActivityIndicator } from "react-native";
import { useFocusEffect } from "expo-router";
import { AppBar } from "../../src/components/AppBar";
import { SessionRow } from "../../src/components/SessionRow";
import { getSessionHistory, getLifetimeTotals } from "../../src/data/repo";

type Totals = Awaited<ReturnType<typeof getLifetimeTotals>>;
type Session = Awaited<ReturnType<typeof getSessionHistory>>[number];

export default function StatistiekenScreen() {
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  if (loadError) throw loadError;

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.all([getSessionHistory(100), getLifetimeTotals()]).then(([s, t]) => {
        if (cancelled) return;
        setSessions(s.filter((row) => row.endedAt));
        setTotals(t);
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
      <AppBar title="Statistieken" />
      {sessions === null ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#00873a" />
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 24 }}>
          <View className="flex-row justify-between bg-surface rounded-2xl p-4 mb-4">
            <View className="items-center flex-1">
              <Text className="text-text text-lg font-medium">
                {Math.round((totals?.totalSeconds ?? 0) / 60)}
              </Text>
              <Text className="text-muted text-xs">minuten totaal</Text>
            </View>
            <View className="items-center flex-1">
              <Text className="text-text text-lg font-medium">
                {((totals?.totalDistanceM ?? 0) / 1000).toFixed(1)}
              </Text>
              <Text className="text-muted text-xs">km totaal</Text>
            </View>
            <View className="items-center flex-1">
              <Text className="text-text text-lg font-medium">{totals?.totalCalories ?? 0}</Text>
              <Text className="text-muted text-xs">kcal totaal</Text>
            </View>
          </View>

          {sessions.length === 0 ? (
            <Text className="text-muted text-base text-center mt-8">
              Nog geen trainingen afgerond. Je eerste sessie verschijnt hier zodra je klaar bent.
            </Text>
          ) : (
            sessions.map((s) => (
              <SessionRow
                key={s.id}
                startedAt={s.startedAt}
                endedAt={s.endedAt}
                distanceM={s.distanceM}
                calories={s.calories}
              />
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}
