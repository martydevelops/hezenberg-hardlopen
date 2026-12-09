// Primitive: App bar — spec in replica/design/components.md ("App bar").
// Reference implementation for /replica-build; see Button.tsx for the scaffolding note.

import { View, Text, Pressable } from "react-native";
import { ChevronLeft, Share2 } from "lucide-react-native"; // open icon set — never the original's icons

export type AppBarProps = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  trailing?: React.ReactNode; // e.g. a Share2/Settings icon button, screen-specific
};

export function AppBar({ title, subtitle, onBack, trailing }: AppBarProps) {
  return (
    <View
      accessibilityRole="header"
      className="bg-accent px-4 pt-12 pb-3 flex-row items-center"
    >
      {onBack && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Terug"
          onPress={onBack}
          className="mr-2 -ml-2 p-2"
        >
          <ChevronLeft color="#ffffff" size={24} />
        </Pressable>
      )}
      <View className="flex-1">
        <Text className="text-on-accent text-lg font-bold">{title}</Text>
        {subtitle ? (
          <Text className="text-on-accent text-sm opacity-85">{subtitle}</Text>
        ) : null}
      </View>
      {trailing}
    </View>
  );
}
