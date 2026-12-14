// S11 — "Voortgang": unlocked for everyone in this clone (no paywall — see
// recon.md). Real charts over the last 8 weeks, built on react-native-svg,
// plus the same personal-records read the route/records screen (S13) uses.
import { useCallback, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator } from "react-native";
import { useFocusEffect } from "expo-router";
import { AppBar } from "../../src/components/AppBar";
import { WeeklyBarChart } from "../../src/components/WeeklyBarChart";
import { getLifetimeTotals, getSessionHistory } from "../../src/data/repo";
import { buildWeeklyTotals } from "../../src/lib/progress";
import { computePersonalRecords, type PersonalRecords } from "../../src/data/records";

export default function VoortgangScreen() {
  const [totals, setTotals] = useState<Awaited<ReturnType<typeof getLifetimeTotals>> | null>(null);
  const [weeks, setWeeks] = useState<ReturnType<typeof buildWeeklyTotals> | null>(null);
  const [records, setRecords] = useState<PersonalRecords | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  if (loadError) throw loadError;

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.all([getLifetimeTotals(), getSessionHistory(500), computePersonalRecords()]).then(
        ([t, history, r]) => {
          if (cancelled) return;
          setTotals(t);
          setWeeks(buildWeeklyTotals(history));
          setRecords(r);
        }
      ).catch((e) => {
        if (!cancelled) setLoadError(e instanceof Error ? e : new Error(String(e)));
      });
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const loading = totals === null || weeks === null;

  return (
    <View className="flex-1 bg-bg">
      <AppBar title="Voortgang" />
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#00873a" />
        </View>
      ) : totals.sessionCount === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-muted text-base text-center">
            Zodra je een paar trainingen hebt afgerond, zie je hier je voortgang in duur en
            afstand — zonder vergrendeling.
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 24 }}>
          <Text className="text-text text-base mb-4">
            {totals.sessionCount} trainingen afgerond, samen{" "}
            {((totals.totalDistanceM ?? 0) / 1000).toFixed(1)} km.
          </Text>

          <WeeklyBarChart
            title="Afstand per week"
            unit="km"
            color="#00873a"
            weeks={weeks.map((w) => ({ weekLabel: w.weekLabel, value: w.distanceKm }))}
          />
          <WeeklyBarChart
            title="Duur per week"
            unit="min"
            color="#7a8a1a"
            weeks={weeks.map((w) => ({ weekLabel: w.weekLabel, value: w.durationMin }))}
          />

          {records && (records.fastestPaceMinPerKm || records.longestDistanceM) ? (
            <View className="bg-surface rounded-2xl p-4">
              <Text className="text-text text-sm font-semibold mb-2">Persoonlijke records</Text>
              {records.fastestPaceMinPerKm ? (
                <Text className="text-muted text-sm">
                  Snelste tempo: {records.fastestPaceMinPerKm.toFixed(1)} min/km
                </Text>
              ) : null}
              {records.longestDistanceM ? (
                <Text className="text-muted text-sm">
                  Langste afstand: {(records.longestDistanceM / 1000).toFixed(1)} km
                </Text>
              ) : null}
              {records.longestDurationMin ? (
                <Text className="text-muted text-sm">
                  Langste training: {Math.round(records.longestDurationMin)} min
                </Text>
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}
