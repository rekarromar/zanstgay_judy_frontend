import type { NewQuestion } from "~~/shared/types/admin";

// Columns of the Excel template: question, 4 answers, number of the right one, level, explanation.
const ANSWERS = 4;
export const SHEET_LIMIT = 500;
export type SheetError = "prompt" | "answers" | "right" | "level" | "long" | "date";
export interface SheetResult {
  questions: NewQuestion[];
  errors: Array<{ row: number; error: SheetError }>;
}
interface Words {
  title: string;
  levels: Record<string, NewQuestion["difficulty"]>;
  trueFalse: string[];
}

const textOf = (cell: unknown) => String(cell ?? "").trim();
// "٣" and "۳" are the number 3 too.
const digits = (value: string) =>
  value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));

function readRow(cells: unknown[], words: Words): NewQuestion | SheetError {
  if (cells.some((cell) => cell instanceof Date)) return "date";
  const [prompt = "", ...rest] = cells.map(textOf);
  const answers = Array.from({ length: ANSWERS }, (_, i) => rest[i] ?? "");
  const [right = "", level = "", explanation = ""] = rest.slice(ANSWERS);
  const labels = answers.filter(Boolean);
  if (!prompt) return "prompt";
  if (labels.length < 2) return "answers";
  if (!answers[Number(digits(right)) - 1]) return "right";
  if (level && !words.levels[level]) return "level";
  if (prompt.length > 1000 || explanation.length > 2000 || labels.some((label) => label.length > 500)) return "long";
  const isTrueFalse = labels.length === 2 && labels.every((label) => words.trueFalse.includes(label));
  return {
    prompt,
    kind: isTrueFalse ? "true_false" : "single_choice",
    difficulty: words.levels[level] ?? "easy",
    explanation: explanation || null,
    options: answers
      .map((label, i) => ({ label, isCorrect: i === Number(digits(right)) - 1 }))
      .filter((option) => option.label),
  };
}

// Questions of the first sheet of an Excel file. Null when it is not our template.
export async function readQuestionSheet(file: File, words: Words): Promise<SheetResult | null> {
  const { readSheet } = await import("read-excel-file/browser");
  const [head, ...rows] = await readSheet(file);
  if (textOf(head?.[0]) !== words.title) return null;
  const result: SheetResult = { questions: [], errors: [] };
  rows.forEach((cells, i) => {
    if (!cells.some((cell) => textOf(cell))) return;
    const read = readRow(cells, words);
    if (typeof read === "string") result.errors.push({ row: i + 2, error: read });
    else result.questions.push(read);
  });
  return result;
}
