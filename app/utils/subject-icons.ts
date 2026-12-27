// Icon of a subject from words in its name; the first match wins.
const BY_NAME: Array<[RegExp, string]> = [
  [/أصول التفسير|علوم القرآن/, "library"],
  [/الأحكام/, "gavel"],
  [/تفسير|تەفسیر|القرآن|قورئان/, "book-open-text"],
  [/علوم الحديث|مصطلح/, "search"],
  [/حديث|الأربعين|فەرموودە/, "scroll-text"],
  [/السيرة|سیرە/, "map"],
  [/التاريخ|مێژوو/, "landmark"],
  [/أصول الفقه/, "waypoints"],
  [/القواعد/, "key-round"],
  [/مقاصد/, "target"],
  [/الفرائض/, "calculator"],
  [/السياسة/, "users"],
  [/اختلاف|المقارن/, "message-circle"],
  [/الفقه|فیقه/, "scale"],
  [/اليقين/, "mountain"],
  [/الأديان|المذاهب/, "globe"],
  [/الدعوة|المنهج/, "compass"],
  [/الفكري/, "brain"],
  [/العقيدة|عەقیدە/, "shield-check"],
  [/العروض/, "mic-vocal"],
  [/البلاغة/, "feather"],
  [/الصرف/, "spell-check"],
  [/النحو|العربية|زمان/, "languages"],
  [/آداب طالب/, "graduation-cap"],
  [/التربية/, "sprout"],
  [/التزكية/, "heart"],
  [/المنطق|الفلسفة/, "brain"],
  [/المهارات|کارامەیی/, "lightbulb"],
];
const BY_FIELD: Record<string, string> = {
  quran: "book-open-text",
  sunnah: "scroll-text",
  fiqh: "scale",
  aqidah: "shield-check",
  arabic: "languages",
  tazkiyah: "heart",
  sirah: "map",
  skills: "lightbulb",
};

// Icons a manager can choose.
export const SUBJECT_ICONS = [
  ...new Set([
    ...BY_NAME.map(([, icon]) => icon),
    ...["footprints", "milestone", "moon-star", "star", "sun", "hand-heart", "hand-coins", "mic", "quote", "pen-tool"],
    ...["clock", "cpu"],
  ]),
];

interface Named {
  title: string;
  field: string | null;
  icon?: string | null;
}

// The chosen icon, else one that fits the name, else the one of its field.
export function subjectIcon({ title, field, icon }: Named): string {
  return icon || BY_NAME.find(([words]) => words.test(title))?.[1] || BY_FIELD[field ?? ""] || "book-open-text";
}
