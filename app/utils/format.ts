const ZONE = "Asia/Baghdad";
const DAY = 86_400_000;
const WEEKDAYS = ["یەکشەممە", "دووشەممە", "سێشەممە", "چوارشەممە", "پێنجشەممە", "هەینی", "شەممە"];
const SHORT_DAYS = ["ی", "د", "س", "چ", "پ", "هـ", "ش"];
const MONTHS = [
  "کانوونی دووەم",
  "شوبات",
  "ئازار",
  "نیسان",
  "ئایار",
  "حوزەیران",
  "تەمموز",
  "ئاب",
  "ئەیلوول",
  "تشرینی یەکەم",
  "تشرینی دووەم",
  "کانوونی یەکەم",
];
const ORDINALS = ["یەکەم", "دووەم", "سێیەم", "چوارەم", "پێنجەم", "شەشەم", "حەوتەم", "هەشتەم", "نۆیەم", "دەیەم"];

// Western digits → Kurdish digits.
export function num(value: number | string | null | undefined): string {
  return String(value ?? "").replace(/\d/g, (digit) => "٠١٢٣٤٥٦٧٨٩"[+digit]!);
}

// 0.42 or 42 → ٤٢٪.
export function percent(value: number): string {
  return `${num(Math.round(value))}٪`;
}

// Date parts in Baghdad, whatever the device uses.
function parts(value: string | Date) {
  // A plain day has no time zone.
  const date = typeof value === "string" && value.length === 10 ? new Date(`${value}T09:00:00Z`) : new Date(value);
  const get = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  const day = `${get.year}-${get.month}-${get.day}`;
  return {
    day,
    year: +get.year!,
    month: +get.month!,
    date: +get.day!,
    hour: +get.hour! % 24,
    minute: get.minute!,
    weekday: new Date(`${day}T00:00:00Z`).getUTCDay(),
  };
}

// Local day as 2026-12-26.
export function localDay(value: string | Date = new Date()): string {
  return parts(value).day;
}

// ٨:٣٠, on a 12 hour clock.
export function clock(value: string | Date): string {
  const { hour, minute } = parts(value);
  return num(`${hour % 12 || 12}:${minute}`);
}

// ٨:٠٠ی بەیانی, from 08:00 or a moment.
export function clockLong(value: string | Date): string {
  const [hour, minute] =
    typeof value === "string" && value.length === 5
      ? [+value.slice(0, 2), value.slice(3)]
      : [parts(value).hour, parts(value).minute];
  return `${num(`${hour % 12 || 12}:${minute}`)}ی ${hour < 12 ? "بەیانی" : hour < 16 ? "دوانیوەڕۆ" : "ئێوارە"}`;
}

// شەممە.
export function weekday(value: string | Date): string {
  return WEEKDAYS[parts(value).weekday]!;
}

// First letter of the day, for small charts.
export function weekdayShort(value: string | Date): string {
  return SHORT_DAYS[parts(value).weekday]!;
}

// ٢٦/١٢.
export function shortDate(value: string | Date): string {
  const { date, month } = parts(value);
  return num(`${date}/${month}`);
}

// ٢٦ی کانوونی یەکەم.
export function monthDate(value: string | Date): string {
  const { date, month } = parts(value);
  return `${num(date)}ی ${MONTHS[month - 1]}`;
}

// ١٢ / ٤ / ٢٠٠٢.
export function fullDate(value: string | Date): string {
  const { date, month, year } = parts(value);
  return num(`${date} / ${month} / ${year}`);
}

// ٢٦/١٢/٢٠٢٦.
export function numericDate(value: string | Date): string {
  const { date, month, year } = parts(value);
  return num(`${date}/${month}/${year}`);
}

// Whole days from today to a day; 0 is today.
export function daysUntil(value: string | Date): number {
  return Math.round((Date.parse(`${parts(value).day}T00:00:00Z`) - Date.parse(`${localDay()}T00:00:00Z`)) / DAY);
}

// ئەمڕۆ, دوێنێ, a weekday in the last week, else the date.
export function dayName(value: string | Date): string {
  const days = -daysUntil(value);
  if (days === 0) return "ئەمڕۆ";
  if (days === 1) return "دوێنێ";
  if (days === -1) return "سبەی";
  return days > 1 && days < 7 ? weekday(value) : shortDate(value);
}

// ١٢ خولەک لەمەوبەر.
export function ago(value: string | Date): string {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60_000);
  if (minutes < 2) return "ئێستا";
  if (minutes < 60) return `${num(minutes)} خولەک لەمەوبەر`;
  if (daysUntil(value) === 0) return `${num(Math.floor(minutes / 60))} کاتژمێر لەمەوبەر`;
  const days = -daysUntil(value);
  return days === 1 ? "دوێنێ" : `${num(days)} ڕۆژ لەمەوبەر`;
}

// 1100 → ١٨:٢٠.
export function duration(seconds: number | null | undefined): string {
  const total = Math.max(0, Math.floor(seconds ?? 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, "0");
  return num(hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`);
}

// 1 → یەکەم.
export function ordinal(value: number): string {
  return ORDINALS[value - 1] ?? num(value);
}

// First letter of a name. ئ is followed by its vowel.
export function initial(name: string | null | undefined): string {
  const text = (name ?? "").trim();
  return text.startsWith("ئ") ? text.slice(0, 2) : text.slice(0, 1);
}

// Local day and time in Baghdad → moment for the API.
export function toMoment(day: string, time: string): string {
  return new Date(`${day}T${time}:00+03:00`).toISOString();
}

// Moment → { day, time } for inputs.
export function fromMoment(value: string | null | undefined): { day: string; time: string } {
  if (!value) return { day: "", time: "" };
  const { day, hour, minute } = parts(value);
  return { day, time: `${String(hour).padStart(2, "0")}:${minute}` };
}

// ٢٦ی کانوونی یەکەمی ٢٠٢٦.
export function longDate(value: string | Date): string {
  return `${monthDate(value)}ی ${num(parts(value).year)}`;
}

const NUMBERS = ["", "یەک", "دوو", "سێ", "چوار", "پێنج", "شەش", "حەوت", "هەشت", "نۆ", "دە"];

// 3 → سێ, 14 → ١٤.
export function word(value: number): string {
  return NUMBERS[value] || num(value);
}

// Time since a day: ئەمڕۆ, دوێنێ, سێ ڕۆژ, دوو هەفتە.
export function since(value: string | Date): string {
  const days = -daysUntil(value);
  if (days <= 0) return "ئەمڕۆ";
  if (days === 1) return "دوێنێ";
  return days % 7 === 0 && days < 60 ? `${word(days / 7)} هەفتە` : `${word(days)} ڕۆژ`;
}

// The list with one row moved to another place.
export function moved<T>(rows: T[], from: number, to: number): T[] {
  const next = [...rows];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
