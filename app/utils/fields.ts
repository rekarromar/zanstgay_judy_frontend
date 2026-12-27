// Colour of each field of study, as a CSS value.
const COLORS: Record<string, string> = {
  quran: "var(--quran)",
  sunnah: "var(--color-sunnah)",
  fiqh: "var(--color-fiqh)",
  aqidah: "var(--color-aqidah)",
  arabic: "var(--color-arabic)",
  tazkiyah: "var(--color-tazkiyah)",
  sirah: "var(--color-sirah)",
  skills: "var(--color-skills)",
};

export const FIELD_IDS = Object.keys(COLORS);

// Colour of a field; unknown fields use the brand colour.
export function fieldColor(field: string | null | undefined): string {
  return COLORS[field ?? ""] ?? "var(--quran)";
}
