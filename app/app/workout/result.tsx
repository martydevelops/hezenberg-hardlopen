// S05 — Workout result: stats read back from the session just written.
import { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AppBar } from "../../src/components/AppBar";
import { Button } from "../../src/components/Button";
import { getSession, setSessionFeeling } from "../../src/data/repo";

export default function WorkoutResultScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const router = useRouter();
  const [session, setSession] = useState<Awaited<ReturnType<typeof getSession>> | null>(null);
  const [feeling, setFeeling] = useState<number | null>(null);

  useEffect(() => {
    getSession(sessionId).then(setSession);
  }, [sessionId]);

  if (!session) {
    return (
      <View className="flex-1 bg-bg items-center justify-center">
        <Text className="text-muted text-base">Resultaat laden…</Text>
      </View>
    );
  }

  const durationMin = session.endedAt
    ? Math.round((new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) / 60000)
    : 0;
  const km = ((session.distanceM ?? 0) / 1000).toFixed(2);
  const paceMinPerKm =
    session.distanceM && session.distanceM > 0
      ? (durationMin / (session.distanceM / 1000)).toFixed(1)
      : "—";

  return (
    <View className="flex-1 bg-bg">
      <AppBar title="Goed gedaan" subtitle="Trainingsresultaat" />
      <ScrollView className="flex-1 px-4 pt-6" contentContainerStyle={{ paddingBottom: 24 }}>
        {session.completed === false ? (
          <View className="bg-surface border border-border rounded-xl p-4 mb-4">
            <Text className="text-text text-base font-medium mb-1">Niet helemaal afgemaakt</Text>
            <Text className="text-muted text-sm">
              Deze training telt nog niet mee in je schema. Doe hem later opnieuw en maak hem af.
            </Text>
          </View>
        ) : null}
        <View className="flex-row flex-wrap gap-3 mb-6">
          <View className="bg-surface rounded-2xl p-4 flex-1 min-w-[45%]">
            <Text className="text-text text-xl font-medium">{durationMin} min</Text>
            <Text className="text-muted text-xs">duur</Text>
          </View>
          <View className="bg-surface rounded-2xl p-4 flex-1 min-w-[45%]">
            <Text className="text-text text-xl font-medium">{km} km</Text>
            <Text className="text-muted text-xs">afstand</Text>
          </View>
          <View className="bg-surface rounded-2xl p-4 flex-1 min-w-[45%]">
            <Text className="text-text text-xl font-medium">{paceMinPerKm}</Text>
            <Text className="text-muted text-xs">min/km tempo</Text>
          </View>
          <View className="bg-surface rounded-2xl p-4 flex-1 min-w-[45%]">
            <Text className="text-text text-xl font-medium">
              {session.calories ?? "—"}
            </Text>
            <Text className="text-muted text-xs">
              {session.calories != null ? "kcal (schatting)" : "kcal (vul je gewicht in bij Instellingen)"}
            </Text>
          </View>
          <View className="bg-surface rounded-2xl p-4 flex-1 min-w-[45%]">
            <Text className="text-text text-xl font-medium">{session.stepsCount ?? "—"}</Text>
            <Text className="text-muted text-xs">stappen</Text>
          </View>
        </View>
        <View className="bg-surface rounded-2xl p-4 mb-6">
          <Text className="text-text text-base mb-3 text-center">Hoe voelde het?</Text>
          <View className="flex-row justify-between">
            {[
              { v: 1, e: "😫", l: "Zwaar" },
              { v: 2, e: "😕", l: "Pittig" },
              { v: 3, e: "🙂", l: "Prima" },
              { v: 4, e: "😀", l: "Lekker" },
              { v: 5, e: "🤩", l: "Top" },
            ].map((o) => (
              <Pressable
                key={o.v}
                accessibilityRole="button"
                accessibilityLabel={o.l}
                accessibilityState={{ selected: feeling === o.v }}
                onPress={() => {
                  const next = feeling === o.v ? null : o.v;
                  setFeeling(next);
                  setSessionFeeling(sessionId, next).catch(() => {});
                }}
                className={`items-center rounded-xl px-2 py-2 ${feeling === o.v ? "bg-accent/20 border border-accent" : ""}`}
              >
                <Text style={{ fontSize: 30 }}>{o.e}</Text>
                <Text className="text-muted text-xs">{o.l}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Text className="text-muted text-sm text-center mb-6">
          Deze training staat lokaal en versleuteld op je telefoon. Niets hiervan is naar een
          server verstuurd.
        </Text>
      </ScrollView>
      <View className="px-4 pb-3 pt-2">
        <Button
          label="Bekijk route en records"
          variant="ghost"
          onPress={() => router.push({ pathname: "/workout/review", params: { sessionId } })}
        />
      </View>
      <View className="px-4 pb-8">
        <Button label="Klaar" onPress={() => router.replace("/")} />
      </View>
    </View>
  );
}
