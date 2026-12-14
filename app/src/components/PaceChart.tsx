// Bars of pace per kilometre (shorter bar = slower). Plain react-native-svg.
import { View, Text } from "react-native";
import Svg, { Rect } from "react-native-svg";
import { formatPaceSec, type Split } from "../lib/splits";

export function PaceChart({ splits, width = 300, height = 110 }: { splits: Split[]; width?: number; height?: number }) {
  if (splits.length === 0) return null;
  const paces = splits.map((s) => s.paceSecPerKm);
  const fastest = Math.min(...paces);
  const slowest = Math.max(...paces);
  const gap = 4;
  const bw = Math.max(6, (width - gap * (splits.length - 1)) / splits.length);
  const range = Math.max(slowest - fastest, 30);
  return (
    <View accessibilityLabel={`Tempo per kilometer, snelste ${formatPaceSec(fastest)}, langzaamste ${formatPaceSec(slowest)}`}>
      <Svg width={width} height={height}>
        {splits.map((s, i) => {
          const h = 20 + ((slowest + range * 0.25 - s.paceSecPerKm) / (range * 1.25)) * (height - 20);
          return (
            <Rect
              key={s.km}
              x={i * (bw + gap)}
              y={height - h}
              width={bw}
              height={h}
              rx={3}
              fill={s.paceSecPerKm === fastest ? "#00873a" : "#7fc59b"}
              opacity={s.partial ? 0.5 : 1}
            />
          );
        })}
      </Svg>
      <View className="flex-row justify-between mt-1">
        <Text className="text-muted text-xs">km 1</Text>
        <Text className="text-muted text-xs">snelste {formatPaceSec(fastest)} min/km</Text>
        <Text className="text-muted text-xs">km {splits.length}</Text>
      </View>
    </View>
  );
}
