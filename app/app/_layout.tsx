import "../global.css";
import { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { View, Text, ActivityIndicator } from "react-native";
import { runMigrations } from "../src/db/client";
import { rescheduleReminders } from "../src/lib/reminders";
import { StatusBar } from "expo-status-bar";
import { getSettings } from "../src/data/repo";
import { backgroundFor, setThemePreference, themeVars, useResolvedScheme } from "../src/lib/theme";

// Shown by expo-router when any screen throws while rendering. Keeps the real
// message and stack on screen instead of a blank page, so a crash can be
// diagnosed straight from a phone.
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <View className="flex-1 bg-bg px-4 pt-16">
      <Text className="text-danger text-lg font-bold mb-2">Er ging iets mis</Text>
      <Text className="text-text text-sm mb-3">{String(error?.message ?? error)}</Text>
      <Text selectable className="text-muted text-xs mb-4">
        {String(error?.stack ?? "").slice(0, 1500)}
      </Text>
      <Text className="text-accent text-base" onPress={retry}>
        Opnieuw proberen
      </Text>
    </View>
  );
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scheme = useResolvedScheme();

  useEffect(() => {
    runMigrations()
      .then(() => {
        setReady(true);
        getSettings()
          .then((s) => s && setThemePreference((s.theme as any) ?? "system"))
          .catch(() => {});
        rescheduleReminders().catch((e) => console.warn("reminders failed", e));
      })
      .catch((e) => setError(String(e?.message ?? e)));
  }, []);

  if (error) {
    return (
      <View className="flex-1 items-center justify-center bg-bg px-6">
        <Text className="text-base text-danger text-center">
          De lokale database kon niet worden geopend.{"\n"}
          {error}
        </Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View className="flex-1 items-center justify-center bg-bg">
        <ActivityIndicator color="#00873a" />
      </View>
    );
  }

  return (
    <View style={[{ flex: 1 }, themeVars(scheme)]}>
    <StatusBar style={scheme === "dark" ? "light" : "dark"} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: backgroundFor(scheme) } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="training/[id]" options={{ presentation: "card" }} />
      <Stack.Screen name="workout/active" options={{ gestureEnabled: false }} />
      <Stack.Screen name="workout/freestyle" options={{ gestureEnabled: false }} />
      <Stack.Screen name="workout/result" options={{ gestureEnabled: false }} />
      <Stack.Screen name="workout/review" />
      <Stack.Screen name="schema" />
      <Stack.Screen name="custom/builder" />
      <Stack.Screen name="settings/reminders" />
      <Stack.Screen name="settings/backup" />
      <Stack.Screen name="settings/privacy" />
    </Stack>
    </View>
  );
}
