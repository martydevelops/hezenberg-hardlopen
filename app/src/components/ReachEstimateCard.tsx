// "Hoever kun je komen?" — the simple local isochrone (circle estimate), not
// a true street-network reachability polygon. See src/lib/isochrone.ts for
// why. Shown collapsed by default: this is a nice-to-have for route
// planning, not something that should push the start button down the
// screen.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { MapRoute } from "./MapRoute";
import { useCurrentLocationOnce } from "../hooks/useCurrentLocationOnce";
import { estimateReachRadiusM, DEFAULT_ASSUMED_PACE_MIN_PER_KM } from "../lib/isochrone";

export function ReachEstimateCard({
  runMinutes,
  paceMinPerKm,
}: {
  runMinutes: number;
  paceMinPerKm?: number | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const { location, denied, loading } = useCurrentLocationOnce(expanded);
  const pace = paceMinPerKm ?? DEFAULT_ASSUMED_PACE_MIN_PER_KM;
  const radiusM = estimateReachRadiusM(pace, runMinutes);

  return (
    <View className="bg-surface rounded-2xl mb-6 overflow-hidden">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={expanded ? "Verberg bereik-schatting" : "Toon hoever je ongeveer kunt komen"}
        onPress={() => setExpanded((v) => !v)}
        className="flex-row items-center justify-between p-4"
      >
        <Text className="text-text text-base flex-1">Hoever kun je ongeveer komen?</Text>
        {expanded ? (
          <ChevronUp color="#696969" size={20} />
        ) : (
          <ChevronDown color="#696969" size={20} />
        )}
      </Pressable>
      {expanded ? (
        <View className="px-4 pb-4">
          {denied ? (
            <Text className="text-muted text-sm">
              Locatietoestemming geweigerd — zet die aan om een schatting te zien.
            </Text>
          ) : loading || !location ? (
            <Text className="text-muted text-sm">Locatie ophalen…</Text>
          ) : (
            <>
              <MapRoute
                points={[]}
                circle={{ center: location, radiusM, label: "Geschat bereik" }}
                heightClassName="h-40"
              />
              <Text className="text-muted text-xs mt-2">
                Een ruwe schatting op basis van {paceMinPerKm ? "jouw gemiddelde tempo" : "een aangenomen tempo"}{" "}
                ({pace.toFixed(1)} min/km) × {runMinutes} minuten hardlopen — geen echte
                routeberekening over straten, alleen een cirkel als richtlijn.
              </Text>
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}
