export type ReleaseStatus = "hidden" | "open" | "live";
export interface Release {
  id: string;
  status: ReleaseStatus;
  openedAt: string | null;
  liveUrl: string | null;
  liveStartsAt: string | null;
  liveEndsAt: string | null;
}
export interface ReleaseRow extends Release {
  type: "lesson" | "exam";
  title: string;
  ready: boolean;
  published?: boolean;
  missingLesson?: string | null;
  previewState: string;
  number?: number;
  videoId?: string | null;
  durationSeconds?: number;
}
export interface ReleaseSection extends Release {
  title: string;
  rows: ReleaseRow[];
}
export interface ReleaseItem extends Release {
  type: "subject" | "reading";
  title: string;
  field: string;
  icon: string | null;
  book: string | null;
  description: string;
  previewState: string;
  uses: number;
  total: number;
  open: number;
  sections: ReleaseSection[];
}
export interface ReleaseNode extends Release {
  parentId: string | null;
  name: string;
  depth: number;
  items: ReleaseItem[];
}
export function useReleaseTree() {
  return useLoad<{ cohort: { id: string; name: string; status: string }; nodes: ReleaseNode[] }>(
    useCohortPath("/release-tree"),
  );
}

// A lesson can be reused. Match the plan item as well as its lesson.
export function useLessonReleases() {
  const tree = useReleaseTree();
  const entries = computed(
    () =>
      new Map(
        (tree.data.value?.nodes ?? []).flatMap((node) =>
          node.items.flatMap((item) =>
            item.sections.flatMap((section) => section.rows.map((row) => [item.id + ":" + row.id, row] as const)),
          ),
        ),
      ),
  );
  return {
    releaseOf: (itemId: string, lessonId: string) => entries.value.get(itemId + ":" + lessonId),
    refreshReleases: tree.refresh,
  };
}
