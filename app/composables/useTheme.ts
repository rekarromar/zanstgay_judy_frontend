export type ThemeMode = "light" | "dark" | "system";

// Light, dark or the setting of the device, kept in a cookie so the server draws the right one.
export function useTheme() {
  const mode = useCookie<ThemeMode>("judi_theme", {
    default: () => "system",
    maxAge: 31_536_000,
    sameSite: "lax",
    path: "/",
  });
  const device = usePreferredDark();
  const dark = computed(() => (mode.value === "system" ? device.value : mode.value === "dark"));
  return { mode, dark };
}
