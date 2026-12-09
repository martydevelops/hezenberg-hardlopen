// Bottom tab bar: 4 tabs, not the original's 5 — the "Apps" cross-promo tab is
// dropped outright (see replica/design/components.md, "Bottom tab bar"). No
// tab is locked: there is no paywall in this clone, every tab is reachable
// from first launch.
import { Tabs } from "expo-router";
import { Footprints, Wrench, ListOrdered, TrendingUp } from "lucide-react-native";

const ACCENT = "#00873a";
const MUTED = "#696969";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: ACCENT,
        tabBarInactiveTintColor: MUTED,
        tabBarStyle: { borderTopColor: "#dceae7" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Trainingen",
          tabBarIcon: ({ color, size }) => <Footprints color={color} size={size} />,
          tabBarAccessibilityLabel: "Trainingen",
        }}
      />
      <Tabs.Screen
        name="aangepast"
        options={{
          title: "Aangepast",
          tabBarIcon: ({ color, size }) => <Wrench color={color} size={size} />,
          tabBarAccessibilityLabel: "Aangepaste workouts",
        }}
      />
      <Tabs.Screen
        name="statistieken"
        options={{
          title: "Statistieken",
          tabBarIcon: ({ color, size }) => <ListOrdered color={color} size={size} />,
          tabBarAccessibilityLabel: "Statistieken",
        }}
      />
      <Tabs.Screen
        name="voortgang"
        options={{
          title: "Voortgang",
          tabBarIcon: ({ color, size }) => <TrendingUp color={color} size={size} />,
          tabBarAccessibilityLabel: "Voortgang",
        }}
      />
    </Tabs>
  );
}
