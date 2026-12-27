import type { SectionView } from "~~/shared/types/study";

// Name of a section; one saved as only a number becomes "بەشی ١".
export function useSectionName() {
  const { t } = useI18n();
  return (section: SectionView, number: number) => {
    const title = section.title.trim();
    return !title || /^\d+$/.test(title) ? t("study.unit", { number: num(Number(title) || number) }) : title;
  };
}
