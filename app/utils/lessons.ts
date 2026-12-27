import type { ExamView, Item, LessonView } from "~~/shared/types/study";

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

// The lesson to continue with: the first open one that is not finished.
export function currentLesson(item: Item | null | undefined): LessonView | undefined {
  return item?.sections
    ?.flatMap((section) => section.rows)
    .find((row): row is LessonView => row.kind === "lesson" && row.state === "open" && !row.completed);
}

// Finished lessons and quizzes of a section.
export const doneIn = (rows: Row[]) => rows.filter((row) => rowState(row) === "done").length;
