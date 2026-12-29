import type { ExamView, Item, ItemView, LessonView } from "~~/shared/types/study";

export type Row = LessonView | ExamView;
export type RowState = "done" | "now" | "open" | "not_opened" | "locked" | "waiting" | "failed" | "closed";

export const ROW_ICONS: Record<RowState, string> = {
  done: "check",
  now: "play",
  open: "play",
  not_opened: "clock",
  locked: "lock",
  waiting: "clock",
  failed: "x",
  closed: "lock",
};

// One word for where the learner is with a lesson or a quiz.
export function rowState(row: Row, isCurrent = false): RowState {
  if (row.kind === "lesson") {
    if (row.completed) return "done";
    return row.state === "open" && isCurrent ? "now" : row.state;
  }
  if (row.state === "passed") return "done";
  return row.state === "running" ? "now" : row.state;
}

export const isClosed = (state: RowState) => ["not_opened", "locked", "closed"].includes(state);

// Address of a row; a closed lesson opens the page that says why, a closed quiz opens nothing.
export function rowLink(base: string, itemId: string, row: Row): string | undefined {
  if (row.kind === "lesson") return `${base}/items/${itemId}/lessons/${row.id}`;
  if (row.state === "running") return `/attempts/${row.attemptId}`;
  if (["passed", "waiting", "failed"].includes(row.state) && row.attemptId) return `/attempts/${row.attemptId}/result`;
  return row.state === "not_opened" || row.state === "locked" ? undefined : `${base}/exams/${row.id}`;
}

// A quiz in a list, with the section or subject it belongs to.
export interface QuizRow {
  quiz: ExamView;
  place: string;
  to?: string;
}

// All quizzes of a term, subject by subject.
export const quizzesOf = (base: string, items: ItemView[]): QuizRow[] =>
  items.flatMap((item) =>
    (item.quizzes ?? []).map((quiz) => ({
      quiz,
      place: item.title,
      to: rowLink(base, item.id, quiz),
    })),
  );

// Prefer the most recently watched recording. A future broadcast has its own date and time.
export function currentLesson(item: Item | null | undefined): LessonView | undefined {
  const rows = (item?.sections ?? [])
    .flatMap((section) => section.rows)
    .filter((row): row is LessonView => row.kind === "lesson" && row.state === "open" && !row.completed);
  const recordings = rows.filter((row) => !row.isLive);
  const started = recordings
    .filter((row) => row.position > 0)
    .sort((a, b) => (b.lastBeatAt ?? "").localeCompare(a.lastBeatAt ?? ""));
  const live = rows
    .filter(
      (row) =>
        row.isLive &&
        row.startsAt &&
        (row.endsAt ? Date.parse(row.endsAt) : Date.parse(row.startsAt) + 3600000) > Date.now(),
    )
    .sort((a, b) => Date.parse(a.startsAt!) - Date.parse(b.startsAt!));
  return started[0] ?? recordings[0] ?? live[0];
}

export function nextAssessment(item: Item | null | undefined) {
  const rows = (item?.sections ?? []).flatMap((section) => section.rows);
  const running = rows.find((row): row is ExamView => row.kind === "exam" && row.state === "running");
  if (running) return running;
  const required = rows.find(
    (row, i): row is ExamView =>
      row.kind === "exam" &&
      row.state === "open" &&
      row.required &&
      !!rows.slice(0, i).findLast((entry): entry is LessonView => entry.kind === "lesson")?.completed,
  );
  return required ?? (item?.final && ["running", "open"].includes(item.final.state) ? item.final : undefined);
}

// Finished lessons and quizzes of a section.
export const doneIn = (rows: Row[]) => rows.filter((row) => rowState(row) === "done").length;
