import "../global.css";
import { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { View, Text, ActivityIndicator } from "react-native";
import { runMigrations } from "../src/db/client";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    runMigrations()
      .then(() => setReady(true))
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
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="training/[id]" options={{ presentation: "card" }} />
      <Stack.Screen name="workout/active" options={{ gestureEnabled: false }} />
      <Stack.Screen name="workout/freestyle" options={{ gestureEnabled: false }} />
      <Stack.Screen name="workout/result" options={{ gestureEnabled: false }} />
      <Stack.Screen name="workout/review" />
      <Stack.Screen name="custom/builder" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="settings/reminders" />
      <Stack.Screen name="settings/backup" />
      <Stack.Screen name="settings/privacy" />
    </Stack>
  );
}
