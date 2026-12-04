"use client";

import { dark } from "@clerk/themes";

import { useCurrentTheme } from "@/hooks/use-current-theme";

/** Clerk appearance that follows the app's light/dark theme. */
export function useClerkAppearance() {
  const theme = useCurrentTheme();
  const isDark = theme === "dark";

  return {
    baseTheme: isDark ? dark : undefined,
    variables: {
      colorPrimary: isDark ? "#7d8fff" : "#2c46e6",
      colorBackground: isDark ? "#111c3b" : "#ffffff",
      colorText: isDark ? "#e6eaf5" : "#14213d",
      colorTextSecondary: isDark ? "#97a1bd" : "#5a6378",
      colorInputBackground: isDark ? "#0c1530" : "#ffffff",
      colorTextOnPrimaryBackground: isDark ? "#0c1530" : "#ffffff",
      borderRadius: "0.5rem",
      fontFamily: "var(--font-instrument), ui-sans-serif, system-ui",
    },
  };
}
