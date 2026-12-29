// Shapes of the data in the staff panel.

// Plan page: a stage or a term.
export interface PlanNode {
  id: string;
  parentId: string | null;
  name: string;
  description: string | null;
  depth: number;
  order: number;
  months: number | null;
  status: "hidden" | "open";
  finalId: string | null;
  isRequired: boolean;
  minOptional: number;
  requireChildren: boolean;
  certificateTemplateId: string | null;
}

// Plan page: a subject or a book to read.
export interface PlanItem {
  id: string;
  nodeId: string;
  type: "subject" | "reading";
  order: number;
  title: string;
  field: string | null;
  icon: string | null;
  subjectId: string | null;
  bookId: string | null;
  // The source book of a subject.
  sourceId: string | null;
  sourceTitle: string | null;
  subjectStatus: "draft" | "published" | "archived" | null;
  missing: number;
  uses: number;
  status: "hidden" | "open";
  isRequired: boolean;
  examId: string | null;
  unlockPercent: number;
  // Shown on the card of a subject.
  lessons: number;
  teacher: string | null;
  // Shown on the card of a book.
  author: string | null;
  pageCount: number | null;
  hasFile: boolean;
}

// A teacher shown on the site; `staffId` is the login account.
export interface Teacher {
  id: string;
  name: string;
  bio: string | null;
  staffId: string | null;
  subjects: Array<{ id: string; title: string; field: string; icon: string | null }>;
}

// An account of the staff panel.
export interface Staff {
  id: string;
  username: string;
  name: string;
  role: "owner" | "manager" | "teacher";
  cohorts: Array<{ id: string; name: string }>;
  programIds: string[];
  disabled: boolean;
  lastSeenAt: string | null;
}

// Plan page: one video lesson of a subject.
export interface PlanLesson {
  id: string;
  title: string;
  description: string | null;
  videoId: string | null;
  durationSeconds: number;
  status: "hidden" | "open";
}

// Plan page: a quiz or the last exam of a subject.
export interface PlanExam {
  id: string;
  lessonId: string | null;
  title: string;
  questionCount: number;
  drawMode: "pick" | "random";
  chosen: number;
  isPublished: boolean;
  durationMinutes: number;
  passPercent: number;
  maxAttempts: number;
}

// Plan page: a section of a subject with everything inside it.
export interface PlanSection {
  id: string;
  title: string;
  status: string;
  lessons: PlanLesson[];
  quizzes: PlanExam[];
  resources: Array<{ id: string; kind: "file" | "note"; title: string }>;
}

export interface SubjectOption {
  id: string;
  title: string;
  field: string;
  status: "draft" | "published";
  icon: string | null;
  book: string | null;
  teacher: string | null;
  places: string[];
  uses: number;
}

export interface PreviewSection {
  title: string;
  rows: Array<{
    id: string;
    type: "exam" | "lesson";
    title: string;
    videoId?: string | null;
    durationSeconds?: number;
    status?: "hidden" | "open" | "live";
    liveStartsAt?: string | null;
    ready?: boolean;
    previewState?: string;
  }>;
}

// A question of an exam.
// The new questions read from an Excel file or a text.
export interface NewQuestion {
  prompt: string;
  kind: "single_choice" | "true_false";
  difficulty: "easy" | "medium" | "hard";
  explanation: string | null;
  options: Array<{ label: string; isCorrect: boolean }>;
}

// A place that holds questions: a subject, a book, or the last exam of a part.
export interface QuestionBank {
  value: string;
  label: string;
  kind: "subject" | "book" | "final";
  partId: string;
  stageId: string;
  count: number;
  subject: { title: string; field: string | null; icon: string | null } | null;
}

export interface Question {
  id: string;
  // Its bank: one of these three.
  subjectId: string | null;
  bookId: string | null;
  nodeId: string | null;
  prompt: string;
  kind: "single_choice" | "true_false";
  difficulty: "easy" | "medium" | "hard";
  points: number;
  explanation: string | null;
  exams: number;
  options: Array<{ id: string; label: string; isCorrect: boolean }>;
}

// A request to join a group.
export interface JoinRequest {
  id: string;
  name: string;
  email: string;
  mode: string;
  gender: string | null;
  age: number | null;
  country: string | null;
  city: string | null;
  phone: string | null;
  message: string | null;
  status: "pending" | "accepted" | "rejected";
  reason: string | null;
  createdAt: string;
  decidedAt: string | null;
  problem: { code: string; fields?: string[] } | null;
}

// Answer after accepting many requests at once.
export interface AcceptedMany {
  accepted: number;
  skipped: Array<{ id: string; code: string }>;
}

// A quote or video of the Motivation page.
export interface MotivationItem {
  id: string;
  kind: "quote" | "video" | "short";
  title: string | null;
  text: string | null;
  arabic: string | null;
  source: string | null;
  videoId: string | null;
  durationSeconds: number | null;
  status: "draft" | "published";
  // How many learners saw it.
  seen: number;
}

// Page editor: one input of a section.
export interface PageField {
  key: string;
  // Name of the label when it is not the key.
  label?: string;
  // cards: a fixed list of boxes, each with its own inputs.
  kind: "line" | "area" | "quran" | "number" | "list" | "pairs" | "cards";
  fields?: PageField[];
}
