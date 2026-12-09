// Small bar chart for S11's "Voortgang" — built on react-native-svg (already
// a dependency for the route map's own needs elsewhere), no external
// charting library. Fixed internal coordinate space stretched to the
// container's width via preserveAspectRatio="none", the standard
// react-native-svg pattern for a responsive chart.
import { View, Text } from "react-native";
import Svg, { Rect } from "react-native-svg";

const CHART_HEIGHT = 120;
const VIEW_WIDTH = 320;
const GAP = 6;

export interface WeeklyBarChartProps {
  title: string;
  unit: string;
  weeks: Array<{ weekLabel: string; value: number }>;
  color: string;
}

export function WeeklyBarChart({ title, unit, weeks, color }: WeeklyBarChartProps) {
  const max = Math.max(1, ...weeks.map((w) => w.value));
  const n = Math.max(1, weeks.length);
  const barWidth = (VIEW_WIDTH - GAP * (n + 1)) / n;

  return (
    <View className="bg-surface rounded-2xl p-4 mb-4">
      <Text className="text-text text-sm font-semibold mb-3">{title}</Text>
      <Svg width="100%" height={CHART_HEIGHT} viewBox={`0 0 ${VIEW_WIDTH} ${CHART_HEIGHT}`} preserveAspectRatio="none">
        {weeks.map((w, i) => {
          const barHeight = w.value > 0 ? Math.max(3, (w.value / max) * (CHART_HEIGHT - 4)) : 0;
          const x = GAP + i * (barWidth + GAP);
          const y = CHART_HEIGHT - barHeight;
          return <Rect key={i} x={x} y={y} width={barWidth} height={barHeight} rx={3} fill={color} />;
        })}
      </Svg>
      <View className="flex-row mt-1">
        {weeks.map((w, i) => (
          <View key={i} style={{ flex: 1 }} className="items-center">
            <Text className="text-muted text-xs">{w.weekLabel}</Text>
          </View>
        ))}
      </View>
      <Text className="text-muted text-xs mt-2">
        Hoogste week: {max >= 10 ? Math.round(max) : Math.round(max * 10) / 10} {unit}
      </Text>
    </View>
  );
}
