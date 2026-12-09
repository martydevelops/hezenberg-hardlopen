// Primitive: Button — spec in replica/design/components.md ("Button (primary)").
// Reference implementation for /replica-build to drop into the Expo app shell once it exists
// (no Expo project is scaffolded yet — that's replica-build's first step, "app shell first").
// Uses NativeWind classNames mapped to replica/design/tailwind.config.js — no raw hex anywhere.

import { Pressable, Text, ActivityIndicator, PressableProps } from "react-native";

type Variant = "filled" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const sizeClasses: Record<Size, string> = {
  sm: "h-8 px-3",
  md: "h-10 px-4",
  lg: "h-14 px-6",
};

const textSizeClasses: Record<Size, string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg font-bold",
};

const variantClasses: Record<Variant, { container: string; text: string }> = {
  filled: { container: "bg-accent", text: "text-on-accent" },
  ghost: { container: "bg-transparent", text: "text-accent" },
  danger: { container: "bg-danger", text: "text-on-accent" },
};

export type ButtonProps = PressableProps & {
  label: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

export function Button({
  label,
  variant = "filled",
  size = "lg",
  loading = false,
  disabled,
  ...pressableProps
}: ButtonProps) {
  const v = variantClasses[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={`rounded-pill items-center justify-center ${sizeClasses[size]} ${v.container} ${
        isDisabled ? "opacity-40" : "active:scale-[0.98]"
      }`}
      {...pressableProps}
    >
      {loading ? (
        <ActivityIndicator color="#ffffff" />
      ) : (
        <Text className={`${textSizeClasses[size]} ${v.text}`}>{label}</Text>
      )}
    </Pressable>
  );
}
