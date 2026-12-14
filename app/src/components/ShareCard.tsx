// A fixed-size card that gets captured to a PNG and shared (react-native-view-shot).
import { View, Text } from "react-native";

export function ShareCard({
  title,
  date,
  duration,
  km,
  pace,
  extra,
}: {
  title: string;
  date: string;
  duration: string;
  km: string;
  pace: string;
  extra?: string;
}) {
  return (
    <View style={{ width: 360, padding: 24, backgroundColor: "#00873a", borderRadius: 24 }}>
      <Text style={{ color: "#ffffffcc", fontSize: 14 }}>{date}</Text>
      <Text style={{ color: "#ffffff", fontSize: 24, fontWeight: "700", marginBottom: 20 }}>{title}</Text>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Stat label="duur" value={duration} />
        <Stat label="afstand" value={`${km} km`} />
        <Stat label="tempo" value={pace} />
      </View>
      {extra ? <Text style={{ color: "#ffffffcc", fontSize: 13, marginTop: 16 }}>{extra}</Text> : null}
      <Text style={{ color: "#ffffff99", fontSize: 12, marginTop: 20 }}>Hezenberg Hardlopen</Text>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text style={{ color: "#ffffff", fontSize: 22, fontWeight: "600" }}>{value}</Text>
      <Text style={{ color: "#ffffffcc", fontSize: 12 }}>{label}</Text>
    </View>
  );
}
