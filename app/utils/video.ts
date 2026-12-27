// YouTube id from a link or an id.
export function youtubeId(value: string): string | null {
  const text = value.trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  return /(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/.exec(text)?.[1] ?? null;
}
