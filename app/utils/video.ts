// YouTube id from a link or an id.
export function youtubeId(value: string): string | null {
  const text = value.trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    const host = url.hostname.toLowerCase().replace(/^(www\.|m\.|music\.)/, "");
    const [, kind, pathId] = url.pathname.split("/");
    const id =
      host === "youtu.be"
        ? kind
        : ["youtube.com", "youtube-nocookie.com"].includes(host)
          ? kind === "watch"
            ? url.searchParams.get("v")
            : ["shorts", "embed", "live"].includes(kind ?? "")
              ? pathId
              : null
          : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
