import { pixelBasedPreset, type TailwindConfig } from "react-email";

/**
 * Tailwind theme of the e-mails. E-mail clients do not read CSS variables, so the app's
 * dark tokens from globals.css (.dark) are copied here as plain values. Keep both in sync.
 */
const emailTailwindConfig: TailwindConfig = {
  presets: [pixelBasedPreset],
  theme: {
    extend: {
      colors: {
        background: "#121416",
        foreground: "#eef0f2",
        card: "#1b1e22",
        border: "#2a2e34",
        muted: "#23272c",
        "muted-foreground": "#a3a9b1",
        primary: "#ff9f6b",
        "primary-foreground": "#2a1408",
        success: "#8fe0bc",
      },
      fontFamily: {
        sans: ["Manrope", "Segoe UI", "Helvetica", "Arial", "sans-serif"],
      },
    },
  },
};

export { emailTailwindConfig };
