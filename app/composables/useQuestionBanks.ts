import type { Question, QuestionBank } from "~~/shared/types/admin";

// Key of the bank of a question, as in "subjectId:<id>".
export function bankKey(row: Pick<Question, "subjectId" | "bookId" | "nodeId">) {
  if (row.subjectId) return `subjectId:${row.subjectId}`;
  return row.bookId ? `bookId:${row.bookId}` : `nodeId:${row.nodeId}`;
}

// The question banks of the program: stage, then term, then subject. One of them is always chosen.
export function useQuestionBanks() {
  const { t } = useI18n();
  const auth = useAdminAuthStore();
  const { data, error, nodes, items, stages, nameOf } = usePlanPlaces();
  const counts = useLoad<Array<{ ownerId: string; count: number }>>(() =>
    auth.programId ? `/admin/questions/counts?programId=${auth.programId}` : null,
  );
  const bank = ref(String(useRoute().query.bank ?? ""));
  const part = ref("");

  // The terms of a stage come first, then the stage itself for its last exam.
  function partsOf(stage: { id: string }) {
    const inside = nodes.value.filter((node) => node.id !== stage.id && stageOf(node.id) === stage.id);
    return [...inside, ...nodes.value.filter((node) => node.id === stage.id)];
  }
  function stageOf(id: string): string {
    const node = nodes.value.find((row) => row.id === id);
    return node?.parentId ? stageOf(node.parentId) : id;
  }

  function banksOf(partId: string, stage: string): QuestionBank[] {
    const rows = new Map<string, QuestionBank>();
    const add = (value: string, label: string, kind: QuestionBank["kind"], subject: QuestionBank["subject"] = null) => {
      const count = counts.data.value?.find((row) => value.endsWith(row.ownerId))?.count ?? 0;
      if (!rows.has(value)) rows.set(value, { value, label, kind, subject, count, partId, stageId: stage });
    };
    const here = items.value.filter((item) => item.nodeId === partId);
    for (const item of here) if (item.subjectId) add(`subjectId:${item.subjectId}`, item.title, "subject", item);
    for (const item of here) {
      if (item.bookId) add(`bookId:${item.bookId}`, item.title, "book");
      if (item.sourceId) add(`bookId:${item.sourceId}`, item.sourceTitle ?? item.title, "book");
    }
    add(`nodeId:${partId}`, t("admin.questions.final"), "final");
    return [...rows.values()];
  }

  const all = computed(() =>
    stages.value.flatMap((stage) => partsOf(stage).flatMap((node) => banksOf(node.id, stage.id))),
  );
  const current = computed(
    () =>
      all.value.find((row) => row.value === bank.value && row.partId === part.value) ??
      all.value.find((row) => row.value === bank.value) ??
      all.value[0],
  );
  // Subjects, books and the last exam of a term, each in its own tab.
  const inTerm = computed(() => all.value.filter((row) => row.partId === current.value?.partId));
  const banks = computed(() => inTerm.value.filter((row) => row.kind === current.value?.kind));
  const kinds = computed(() => [...new Set(inTerm.value.map((row) => row.kind))]);

  function choose(row?: QuestionBank) {
    if (!row) return;
    bank.value = row.value;
    part.value = row.partId;
  }
  const kind = computed({
    get: () => current.value?.kind ?? "subject",
    set: (value) => choose(inTerm.value.find((row) => row.kind === value)),
  });
  const stage = computed({
    get: () => current.value?.stageId ?? "",
    set: (id) => choose(all.value.find((row) => row.stageId === id)),
  });
  const term = computed({
    get: () => current.value?.partId ?? "",
    set: (id) => choose(all.value.find((row) => row.partId === id)),
  });
  const parts = computed(() => {
    const row = stages.value.find((node) => node.id === stage.value);
    if (!row) return [];
    return partsOf(row).map((node) => ({
      id: node.id,
      name: node.id === row.id ? t("admin.questions.stage_final") : node.name,
    }));
  });

  // "الفقه، وەرزی یەکەم، قۆناغی یەکەم"
  const pathOf = (row: QuestionBank) => `${row.label}، ${nameOf(row.partId)}`;

  return {
    ready: computed(() => !!data.value),
    error,
    all,
    banks,
    kinds,
    kind,
    current,
    stages,
    stage,
    parts,
    term,
    choose,
    pathOf,
    refreshCounts: counts.refresh,
  };
}
