// replica/design/components.md "Step row (routine list item)".
import { View, Text } from "react-native";
import { Check } from "lucide-react-native";
import type { PlanStep } from "../data/plan";

export function StepRow({
  step,
  state,
}: {
  step: PlanStep;
  state: "upcoming" | "current" | "done";
}) {
  const label = step.kind === "run" ? "Hardlopen" : "Wandelen";
  return (
    <View
      className={`flex-row items-center py-3 px-1 ${
        state === "current" ? "border-l-4 border-accent pl-2" : ""
      }`}
    >
      <Text className={state === "upcoming" ? "text-muted text-base flex-1" : "text-text text-base flex-1"}>
        {label}
      </Text>
      <Text className="text-muted text-sm mr-2">{step.minutes} minuten</Text>
      {state === "done" ? <Check color="#7a8a1a" size={18} /> : null}
    </View>
  );
}
