import type { PlanItem, PlanNode } from "~~/shared/types/admin";

export const usePlanHistory = () => useState<Record<string, string>>("plan-history", () => ({}));

// The plan of the current program, and the stage and term chosen in a list.
export function usePlanPlaces() {
  const auth = useAdminAuthStore();
  const plan = useLoad<{ levels: { depth: number; name: string }[]; nodes: PlanNode[]; items: PlanItem[] }>(() =>
    auth.program ? `/admin/programs/${auth.program.id}/nodes` : null,
  );
  const stageId = ref("");
  const termId = ref("");
  const nodes = computed(() => plan.data.value?.nodes ?? []);
  const items = computed(() => plan.data.value?.items ?? []);
  const stages = computed(() => nodes.value.filter((node) => !node.parentId));
  const terms = computed(() => nodes.value.filter((node) => node.id !== stageId.value && inside(node, stageId.value)));
  watch(stageId, () => {
    if (!terms.value.some((node) => node.id === termId.value)) termId.value = "";
  });
  const chosen = computed(() => termId.value || stageId.value);

  // Parts that hold subjects and books: the last level of each stage.
  const holders = computed(() =>
    stages.value.flatMap((stage) =>
      nodes.value.filter((node) => inside(node, stage.id) && !nodes.value.some((row) => row.parentId === node.id)),
    ),
  );

  // Is this part the asked one, or somewhere under it?
  function inside(node: PlanNode | undefined, id: string): boolean {
    if (!node) return false;
    return node.id === id || inside(nodeOf(node.parentId), id);
  }
  const nodeOf = (id: string | null) => nodes.value.find((node) => node.id === id);
  const isHere = (nodeId: string) => !chosen.value || inside(nodeOf(nodeId), chosen.value);

  // "وەرزی یەکەم، قۆناغی یەکەم"
  function nameOf(nodeId: string): string {
    const node = nodeOf(nodeId);
    if (!node) return "";
    return node.parentId ? `${node.name}، ${nameOf(node.parentId)}` : node.name;
  }

  // Show the list of one part.
  function show(nodeId: string) {
    stageId.value = stages.value.find((stage) => inside(nodeOf(nodeId), stage.id))?.id ?? "";
    termId.value = nodeId === stageId.value ? "" : nodeId;
  }

  return { ...plan, nodes, items, stages, terms, holders, stageId, termId, chosen, isHere, nameOf, show };
}
