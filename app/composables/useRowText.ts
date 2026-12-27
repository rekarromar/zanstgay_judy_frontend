import type { Row } from "~/utils/lessons";

// Short line under a lesson or a quiz: its length, its live time, or its score.
export function useRowText() {
  const { t } = useI18n();
  return (row: Row): string => {
    const closed = isClosed(rowState(row));
    if (row.kind === "exam") {
      if (row.score !== null && row.state !== "open")
        return t("study.quiz_score", { count: num(row.questions), score: percent(row.score) });
      return closed ? t("study.quiz_later") : t("study.questions", { count: num(row.questions) });
    }
    if (row.isLive && row.startsAt && !row.completed)
      return t("study.live_at", { day: weekday(row.startsAt), time: clock(row.startsAt) });
    if (closed) return t(`state.${row.state}`);
    return row.minutes ? t("study.minutes", { minutes: num(row.minutes) }) : t("study.video");
  };
}
