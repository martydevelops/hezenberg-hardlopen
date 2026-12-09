// S13, repurposed 2026-12-08: was "Strava connect", now "route en records" —
// the local functionality the client actually asked for (route map,
// per-interval pace, personal records, share/export), reached from S05.
// No account, no OAuth, no network call beyond the map's own tile images.
import { useEffect, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AppBar } from "../../src/components/AppBar";
import { Button } from "../../src/components/Button";
import { MapRoute } from "../../src/components/MapRoute";
import { getRoutePoints, getSessionSteps, getSession } from "../../src/data/repo";
import { computePersonalRecords, type PersonalRecords } from "../../src/data/records";
import { shareSessionAsGpx } from "../../src/lib/share";

function formatPace(minPerKm: number) {
  const whole = Math.floor(minPerKm);
  const seconds = Math.round((minPerKm - whole) * 60);
  return `${whole}:${seconds.toString().padStart(2, "0")} min/km`;
}

export default function WorkoutReviewScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const router = useRouter();
  const [points, setPoints] = useState<{ lat: number; lng: number }[] | null>(null);
  const [steps, setSteps] = useState<Awaited<ReturnType<typeof getSessionSteps>> | null>(null);
  const [records, setRecords] = useState<PersonalRecords | null>(null);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    getRoutePoints(sessionId).then((rows) => setPoints(rows.map((r) => ({ lat: r.lat, lng: r.lng }))));
    getSessionSteps(sessionId).then(setSteps);
    computePersonalRecords().then(setRecords);
  }, [sessionId]);

  async function onShare() {
    setSharing(true);
    try {
      await shareSessionAsGpx(sessionId, "Training");
    } catch (e: any) {
      Alert.alert("Delen niet gelukt", e?.message ?? "Onbekende fout");
    } finally {
      setSharing(false);
    }
  }

  const runSteps = (steps ?? []).filter((s) => s.kind === "run" && s.endedAt);

  return (
    <View className="flex-1 bg-bg">
      <AppBar title="Route en records" onBack={() => router.back()} />
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 24 }}>
        <MapRoute points={points ?? []} heightClassName="h-56" />

        {runSteps.length > 0 ? (
          <View className="bg-surface rounded-2xl p-4 mt-4">
            <Text className="text-text text-base mb-2">Tempo per hardloopinterval</Text>
            {runSteps.map((s, i) => {
              const seconds =
                (new Date(s.endedAt!).getTime() - new Date(s.startedAt).getTime()) / 1000;
              const km = (s.distanceM ?? 0) / 1000;
              const pace = km > 0 ? seconds / 60 / km : null;
              return (
                <View key={s.id} className="flex-row justify-between py-1">
                  <Text className="text-muted text-sm">Interval {i + 1}</Text>
                  <Text className="text-text text-sm">
                    {pace ? formatPace(pace) : "—"} · {km.toFixed(2)} km
                  </Text>
                </View>
              );
            })}
            {runSteps.length > 6 ? (
              <Text className="text-muted text-xs mt-2">
                Lange lijst ingekort — alleen de totale tempo-record hieronder telt mee voor
                persoonlijke records.
              </Text>
            ) : null}
          </View>
        ) : null}

        {records ? (
          <View className="bg-surface rounded-2xl p-4 mt-4">
            <Text className="text-text text-base mb-2">Persoonlijke records</Text>
            <View className="flex-row justify-between py-1">
              <Text className="text-muted text-sm">Snelste tempo</Text>
              <Text className="text-text text-sm">
                {records.fastestPaceMinPerKm != null
                  ? `${formatPace(records.fastestPaceMinPerKm)}${
                      records.fastestPaceSessionId === sessionId ? " — deze training!" : ""
                    }`
                  : "nog niet beschikbaar"}
              </Text>
            </View>
            <View className="flex-row justify-between py-1">
              <Text className="text-muted text-sm">Langste afstand</Text>
              <Text className="text-text text-sm">
                {records.longestDistanceM != null
                  ? `${(records.longestDistanceM / 1000).toFixed(1)} km${
                      records.longestDistanceSessionId === sessionId ? " — deze training!" : ""
                    }`
                  : "nog niet beschikbaar"}
              </Text>
            </View>
            <View className="flex-row justify-between py-1">
              <Text className="text-muted text-sm">Langste duur</Text>
              <Text className="text-text text-sm">
                {records.longestDurationMin != null
                  ? `${Math.round(records.longestDurationMin)} min${
                      records.longestDurationSessionId === sessionId ? " — deze training!" : ""
                    }`
                  : "nog niet beschikbaar"}
              </Text>
            </View>
          </View>
        ) : null}

        <Text className="text-muted text-xs text-center mt-6">
          Alles hierboven komt uit je eigen trainingsgeschiedenis op dit toestel. Delen stuurt een
          bestand via het gewone deelvenster van je telefoon — niet naar een account of server.
        </Text>
      </ScrollView>
      <View className="px-4 pb-8 pt-2">
        <Button label="Deel als GPX-bestand" variant="ghost" loading={sharing} onPress={onShare} />
      </View>
    </View>
  );
}
