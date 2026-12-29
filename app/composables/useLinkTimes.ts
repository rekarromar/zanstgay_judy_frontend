// Choices for how long an attendance link works, in minutes or hours.
export function useLinkTimes() {
  const { t } = useI18n();
  const label = (value: number) =>
    value < 60 ? t("attendance.minutes", { count: num(value) }) : t("attendance.hours", { count: num(value / 60) });
  return computed(() => LINK_MINUTES.map((value) => ({ value: String(value), label: label(value) })));
}
