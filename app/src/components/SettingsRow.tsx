// replica/design/components.md "Settings list row".
import { Pressable, Switch, Text, View } from "react-native";
import { ChevronRight } from "lucide-react-native";

export function SettingsRow({
  label,
  sublabel,
  onPress,
  toggle,
  destructive,
}: {
  label: string;
  sublabel?: string;
  onPress?: () => void;
  toggle?: { value: boolean; onChange: (v: boolean) => void };
  destructive?: boolean;
}) {
  if (toggle) {
    return (
      <View
        accessibilityRole="switch"
        accessibilityState={{ checked: toggle.value }}
        className="flex-row items-center justify-between py-4 border-b border-border px-1"
      >
        <View className="flex-1 pr-3">
          <Text className="text-text text-base">{label}</Text>
          {sublabel ? <Text className="text-muted text-sm">{sublabel}</Text> : null}
        </View>
        <Switch value={toggle.value} onValueChange={toggle.onChange} trackColor={{ true: "#00873a" }} />
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center justify-between py-4 border-b border-border px-1 active:bg-surface"
    >
      <View className="flex-1 pr-3">
        <Text className={`text-base ${destructive ? "text-danger" : "text-text"}`}>{label}</Text>
        {sublabel ? <Text className="text-muted text-sm">{sublabel}</Text> : null}
      </View>
      <ChevronRight color={destructive ? "#c62f2f" : "#696969"} size={20} />
    </Pressable>
  );
}
