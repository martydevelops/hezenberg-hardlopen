// NativeWind config (NativeWind brings Tailwind's utility classes to React Native/Expo —
// this replaces replica-design's usual web "Tailwind mapping" since the app's stack is
// Expo/React Native, not a web app; see architecture.md). Generated from
// replica/design/tokens.json — keep both in sync, tokens.json is the source of truth.
//
// With this in place, components use e.g. className="bg-surface text-muted rounded-pill",
// never a raw hex value or an inline magic number, so a later /replica-brand colour swap is a
// one-file edit here, not a hunt through every screen.

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Hezenberg's own real logo colours (green/teal/lime), contrast-fixed — see
        // tokens.json _measured_reference for the raw logo values and why each was darkened.
        bg: "#ffffff",
        surface: "#eff6f5",
        border: "#dceae7",
        "border-input": "#868686",
        text: "#212121",
        muted: "#696969", // text-muted role
        accent: "#00873a", // from logo green #009A41, darkened for AA
        "accent-muted": "#3e8c7e", // from logo teal #88C8BD — large/display text + decorative only
        "accent-highlight": "#7a8a1a", // from logo lime #B9CF31 — sparing use: done-ticks, progress dots
        "on-accent": "#ffffff",
        danger: "#c62f2f",
        warning: "#a85b00",
        success: "#1f7a4d",
      },
      fontFamily: {
        sans: ["Inter", "System"], // "System" is NativeWind/RN's platform-default fallback
        mono: ["Menlo", "monospace"],
      },
      fontSize: {
        xs: ["12px", { lineHeight: "16px", fontWeight: "500" }],
        sm: ["14px", { lineHeight: "20px", fontWeight: "400" }],
        base: ["16px", { lineHeight: "24px", fontWeight: "400" }],
        lg: ["20px", { lineHeight: "28px", fontWeight: "600" }],
        xl: ["28px", { lineHeight: "34px", fontWeight: "700" }],
        display: ["40px", { lineHeight: "44px", fontWeight: "700" }],
        hero: ["56px", { lineHeight: "60px", fontWeight: "700" }],
      },
      spacing: {
        // 4/8-base scale as fixed utility steps (0-8), matching tokens.json "space"
        0: "0px", 1: "4px", 2: "8px", 3: "12px", 4: "16px", 5: "24px", 6: "32px", 7: "48px", 8: "64px",
      },
      borderRadius: {
        sm: "4px",
        md: "8px",
        lg: "16px",
        pill: "999px",
      },
      // NativeWind/React Native has no CSS box-shadow string — shadow is expressed per-platform
      // (elevation on Android, shadowColor/Offset/Opacity/Radius on iOS). Keep "card"/"pop" as
      // named presets in a small shared style helper (e.g. lib/shadow.ts) rather than here;
      // tokens.css documents the intended visual values for reference.
    },
  },
  plugins: [],
};
