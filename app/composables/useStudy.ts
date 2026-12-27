import type { NodeView, Study } from "~~/shared/types/study";

// The study plan of the learner. Someone who is not enrolled goes to the join page.
export function useStudy() {
  const slug = String(useRoute().params.slug);
  const load = useLoad<Study>(`/programs/${slug}/study`);
  watch(
    load.error,
    (error) => {
      if (import.meta.client && ["not_enrolled", "enrollment_not_found"].includes(apiCode(error)))
        void navigateTo(`/programs/${slug}/join`, { replace: true });
    },
    { immediate: true },
  );

  const base = `/programs/${slug}/study`;
  return { ...load, slug, base };
}

// Parts that hold subjects, in order.
export function termsOf(nodes: NodeView[]): NodeView[] {
  return nodes.flatMap((node) => [...(node.items.length ? [node] : []), ...termsOf(node.children)]);
}
