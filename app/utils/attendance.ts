import type { AttendanceStatus, MarkStatus } from "~~/shared/types/attendance";

export const MARKS: MarkStatus[] = ["present", "late", "excused", "absent"];
export const LINK_MINUTES = [5, 10, 15, 30, 60, 120, 300, 600];
export const LINK_DEFAULT = "600";

export const ATTENDANCE_TONES: Record<AttendanceStatus, "ok" | "gold" | "info" | "clay" | "off"> = {
  present: "ok",
  late: "gold",
  excused: "info",
  absent: "clay",
  waiting: "off",
};
