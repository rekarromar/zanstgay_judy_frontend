export type PartState = "open" | "not_opened" | "locked";
export type ExamState = "running" | "passed" | "waiting" | "locked" | "not_opened" | "failed" | "closed" | "open";

export interface LessonView {
  kind: "lesson";
  id: string;
  number: number;
  title: string;
  minutes: number;
  durationSeconds: number;
  state: PartState;
  completed: boolean;
  isLive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  position: number;
  lastBeatAt: string | null;
  // Only for an open, recorded lesson.
  videoId: string | null;
}
export interface ExamView {
  kind: "exam";
  id: string;
  title: string;
  questions: number;
  required: boolean;
  opensAt: string | null;
  attemptsLeft: number;
  attemptsUsed: number;
  score: number | null;
  attemptId: string | null;
  state: ExamState;
  reason?: string;
}
export interface ItemView {
  id: string;
  type: "subject" | "reading";
  title: string;
  field: string;
  icon: string | null;
  isRequired: boolean;
  book: string | null;
  bookId: string | null;
  state: PartState;
  passed: boolean;
  progress: number;
  lessonsDone: number;
  lessonsTotal: number;
  pagesRead: number;
  pageCount: number | null;
  hasFile: boolean;
  quizzes: ExamView[];
}
export interface NodeView {
  id: string;
  name: string;
  description: string;
  depth: number;
  months: number | null;
  state: PartState;
  passed: boolean;
  progress: number;
  givesCertificate: boolean;
  final: ExamView | null;
  certificate: { id: string; serial: string } | null;
  items: ItemView[];
  children: NodeView[];
}
export interface Study {
  program: { slug: string; title: string };
  cohort: { name: string; startsAt: string | null; status: string; chatUrl: string | null } | null;
  mode: string;
  levels: Array<{ depth: number; name: string; pluralName: string }>;
  nodes: NodeView[];
  started: boolean;
  next: (LessonView & { itemId: string; subject: string; field: string }) | null;
  nextQuiz: (ExamView & { itemId: string; subject: string }) | null;
  schedule: Array<{
    itemId: string;
    lessonId: string;
    subject: string;
    lesson: string;
    field: string;
    icon: string | null;
    startsAt: string;
    endsAt: string | null;
  }>;
  bookExam: { itemId: string; title: string; pagesLeft: number; examId: string; state: ExamState } | null;
}
export interface StudyFile {
  id: string;
  kind: "book" | "file" | "note" | "link";
  title: string;
  content: string;
}
export interface SectionView {
  id: string;
  title: string;
  state: PartState;
  rows: Array<LessonView | ExamView>;
}
export interface Item extends ItemView {
  description: string;
  author: string | null;
  node: { id: string; name: string };
  teacher?: { name: string; photo: string | null } | null;
  sections?: SectionView[];
  final?: ExamView | null;
  files?: StudyFile[];
  week?: Array<{ day: string; pages: number }>;
  exam?: (ExamView & { unlockPages: number }) | null;
}
export interface Lesson extends LessonView {
  description: string;
  sectionTitle: string;
  subject: { id: string; title: string; field: string };
  videoId: string | null;
  live: { url: string | null; startsAt: string | null; endsAt: string | null } | null;
  readOnly: boolean;
  enrollmentId: string;
  watchedPercent: number;
  requiredPercent: number;
  next: { id: string; state: PartState } | null;
  note: { id: string; body: string } | null;
  lessons: LessonView[];
  files: StudyFile[];
}
// A quote, reel or video of the Motivation page.
export interface Quote {
  id: string;
  kind: "quote" | "short" | "video";
  seen: boolean;
  title: string;
  text: string;
  arabic: string | null;
  source: string | null;
  author: string | null;
  videoId: string | null;
  durationSeconds: number | null;
}
export interface Motivation {
  today: Quote | null;
  quoteTime: string;
  items: Quote[];
}
