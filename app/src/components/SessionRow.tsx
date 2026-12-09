// replica/design/components.md "Session row".
import { View, Text } from "react-native";

function dayLetter(iso: string) {
  return new Date(iso).toLocaleDateString("nl-NL", { weekday: "short" }).slice(0, 1).toUpperCase();
}

function formatDuration(startedAt: string, endedAt: string | null) {
  if (!endedAt) return "—";
  const minutes = Math.round((new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 60000);
  return `${minutes} min`;
}

export function SessionRow({
  startedAt,
  endedAt,
  distanceM,
  calories,
}: {
  startedAt: string;
  endedAt: string | null;
  distanceM: number | null;
  calories: number | null;
}) {
  return (
    <View className="flex-row items-center py-3 border-b border-border">
      <View className="w-10 h-10 rounded-full bg-surface items-center justify-center mr-3">
        <Text className="text-accent text-sm font-medium">{dayLetter(startedAt)}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-text text-base">
          {new Date(startedAt).toLocaleDateString("nl-NL", { day: "numeric", month: "short" })}
        </Text>
        <Text className="text-muted text-sm">
          {formatDuration(startedAt, endedAt)}
          {distanceM != null ? ` · ${(distanceM / 1000).toFixed(1)} km` : ""}
          {calories != null ? ` · ${calories} kcal` : ""}
        </Text>
      </View>
    </View>
  );
}
