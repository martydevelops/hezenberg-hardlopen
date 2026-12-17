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
  doneFlags,
  onPress,
  onPressTraining,
}: {
  level: Level;
  doneCount: number;
  totalCount: number;
  doneFlags?: boolean[]; // per training, in plan order; falls back to the first doneCount
  onPress: () => void;
  onPressTraining?: (index: number) => void; // tap a numbered circle to open that training
}) {
  const flags = doneFlags ?? Array.from({ length: totalCount }, (_, i) => i < doneCount);
  const nextIndex = flags.findIndex((d) => !d);
  const rows: boolean[][] = [];
  for (let i = 0; i < flags.length; i += 6) rows.push(flags.slice(i, i + 6));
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
        <View className="gap-2">
          {rows.map((row, r) => (
            <View key={r} className="flex-row gap-2">
              {row.map((done, c) => {
                const i = r * 6 + c;
                return (
                  <Pressable
                    key={i}
                    accessibilityRole="button"
                    accessibilityLabel={`Training ${i + 1}${done ? ", gedaan" : ""}`}
                    onPress={() => onPressTraining?.(i)}
                    style={{ flex: 1, aspectRatio: 1, maxWidth: 44 }}
                    className={`rounded-full items-center justify-center ${
                      done
                        ? "bg-accent-highlight"
                        : i === nextIndex
                        ? "border-2 border-on-accent bg-on-accent/10"
                        : "bg-on-accent/25"
                    }`}
                  >
                    {done ? (
                      <Check color="#ffffff" size={16} />
                    ) : (
                      <Text className="text-on-accent text-sm">{i + 1}</Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </Pressable>
  );
}
