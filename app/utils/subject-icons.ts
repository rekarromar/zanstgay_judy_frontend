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

// Address of an uploaded icon; the other icons are names of drawings.
export const iconFile = (icon?: string | null) => (icon?.endsWith(".png") ? `/api/v1/subject-icons/${icon}` : null);

// Any picture becomes a small square PNG, with nothing cut off.
export async function iconPicture(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const size = 256;
    const width = image.naturalWidth || size;
    const height = image.naturalHeight || size;
    const scale = size / Math.max(width, height);
    const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
    const left = (size - width * scale) / 2;
    const top = (size - height * scale) / 2;
    canvas.getContext("2d")!.drawImage(image, left, top, width * scale, height * scale);
    return await new Promise((done, fail) =>
      canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error("Empty picture"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

// The chosen icon, else one that fits the name, else the one of its field.
export function subjectIcon({ title, field, icon }: Named): string {
  return icon || BY_NAME.find(([words]) => words.test(title))?.[1] || BY_FIELD[field ?? ""] || "book-open-text";
}
