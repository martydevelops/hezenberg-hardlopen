// replica/design/components.md "Hero image with goal text and progress icons".
// Own illustration treatment: a flat accent-tinted panel with a level number,
// not a traced photo from the original (see replica/recon.md "Out of scope").
import { Pressable, Text, View } from "react-native";
import { Check } from "lucide-react-native";
import type { Level } from "../data/plan";

export function LevelCard({
  level,
  doneCount,
  totalCount,
  onPress,
}: {
  level: Level;
  doneCount: number;
  totalCount: number;
  onPress: () => void;
}) {
  const allDone = doneCount >= totalCount && totalCount > 0;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${level.title}, ${level.goalLabel}, ${level.weeks} weken, ${level.daysPerWeek} dagen per week`}
      className="rounded-2xl overflow-hidden mb-4 bg-accent active:opacity-90"
    >
      <View className="p-5" style={{ backgroundColor: "rgba(0,135,58,0.55)" }}>
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-on-accent text-lg font-medium">{level.title}</Text>
          {allDone ? (
            <View className="bg-accent-highlight rounded-full p-1">
              <Check color="#ffffff" size={16} />
            </View>
          ) : null}
        </View>
        <Text className="text-on-accent text-base mb-1">{level.goalLabel}</Text>
        <Text className="text-on-accent/80 text-sm mb-3">
          {level.weeks} weken · {level.daysPerWeek} dagen per week
        </Text>
        <View className="flex-row flex-wrap gap-1">
          {Array.from({ length: totalCount }, (_, i) => (
            <View
              key={i}
              className={
                i < doneCount
                  ? "w-3 h-3 rounded-full bg-accent-highlight"
                  : "w-3 h-3 rounded-full bg-on-accent/30"
              }
            />
          ))}
        </View>
      </View>
    </Pressable>
  );
}
