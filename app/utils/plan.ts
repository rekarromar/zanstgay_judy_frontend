type Kind = "subject" | "reading";

// The two sections of a term: subjects to learn, then books to read.
export function sectionsOf<T extends { type: Kind }>(items: T[]): Array<{ kind: Kind; items: T[] }> {
  return (["subject", "reading"] as Kind[]).map((kind) => ({
    kind,
    items: items.filter((item) => item.type === kind),
  }));
}
