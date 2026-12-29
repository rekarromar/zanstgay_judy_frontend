export type MarkStatus = "present" | "late" | "excused" | "absent";
// `waiting`: the link still works and the student has not entered yet.
export type AttendanceStatus = MarkStatus | "waiting";

export interface AttendanceSummary {
  present: number;
  late: number;
  absent: number;
  excused: number;
  percent: number | null;
}

// One class of a group.
export interface AttendanceForm extends AttendanceSummary {
  id: string;
  title: string;
  day: string;
  secondsLeft: number;
  students: number;
}

// `statuses` follows the order of the forms.
export interface AttendanceStudent extends AttendanceSummary {
  id: string;
  userId: string;
  name: string;
  statuses: Array<AttendanceStatus | null>;
}

export interface AttendanceOverview {
  forms: AttendanceForm[];
  students: AttendanceStudent[];
}

export interface AttendanceRow {
  id: string;
  userId: string;
  name: string;
  status: AttendanceStatus | null;
  source: "link" | "staff" | null;
  markedAt: string | null;
}

export interface AttendanceDetail extends AttendanceSummary {
  id: string;
  title: string;
  day: string;
  cohort: string;
  token: string;
  secondsLeft: number;
  rows: AttendanceRow[];
}

// Report of one student.
export interface AttendanceReport extends AttendanceSummary {
  inPerson: boolean;
  rows: Array<{ id: string; title: string; day: string; cohort: string; status: AttendanceStatus }>;
}

// What a student sees behind the link.
export interface AttendanceEntry {
  title: string;
  day: string;
  cohort: string;
  secondsLeft: number;
  status: MarkStatus | null;
  markedAt: string | null;
}
