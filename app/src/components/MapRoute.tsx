// replica/design/components.md "Map view", rendered with Leaflet inside a
// WebView instead of react-native-maps — no Google Maps API key needed, free
// OpenStreetMap tiles. See src/lib/leaflet-html.ts for exactly what goes over
// the network (tile images only, never route or session data) and why.
import { View, Text, ActivityIndicator } from "react-native";
import { WebView } from "react-native-webview";
import { buildLeafletHtml, type LeafletCircle } from "../lib/leaflet-html";

export interface RoutePointInput {
  lat: number;
  lng: number;
}

export function MapRoute({
  points,
  circle,
  heightClassName = "h-48",
}: {
  points: RoutePointInput[];
  circle?: LeafletCircle;
  heightClassName?: string;
}) {
  if (points.length === 0 && !circle) {
    return (
      <View className={`${heightClassName} rounded-2xl bg-surface items-center justify-center`}>
        <ActivityIndicator color="#00873a" />
      </View>
    );
  }

  const html = buildLeafletHtml({ points, circle });

  return (
    <View className={`${heightClassName} rounded-2xl overflow-hidden`}>
      <WebView
        source={{ html }}
        style={{ flex: 1 }}
        scrollEnabled={false}
        // The map is a passive, read-only view here — no form data, no
        // navigation away from this bundled HTML.
        originWhitelist={["*"]}
      />
      {points.length === 0 && circle ? (
        <Text className="absolute bottom-1 left-2 text-xs text-muted bg-bg/70 px-1 rounded">
          Schatting, geen echte route
        </Text>
      ) : null}
    </View>
  );
}
