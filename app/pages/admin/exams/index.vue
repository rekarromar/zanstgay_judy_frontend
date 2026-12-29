<script setup lang="ts">
type State = "waiting" | "published" | "open" | "closed" | "no_questions" | "draft";
interface Exam {
  id: string;
  title: string;
  kind: string;
  parent: string;
  nodeIds: string[];
  learners: number;
  missingQuestions: boolean;
  state: State;
}
type Tab = "all" | "waiting" | "open" | "draft";

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager", group: true });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.exams") });
const auth = useAdminAuthStore();
const api = useApi();
const route = useRoute();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<{ members: number; rows: Exam[] }>(() =>
  auth.cohortId
    ? `/admin/exams?cohortId=${auth.cohortId}`
    : auth.programId
      ? `/admin/exams?programId=${auth.programId}`
      : null,
);
const large = useMediaQuery("(width >= 768px)");
const tab = ref<Tab>(route.query.tab === "draft" ? "draft" : "all");
const chosen = ref(String(route.query.exam ?? ""));
const adding = reactive({ open: false, kind: "subject_final", place: "", title: "" });
const inTab = (row: Exam, value: Tab) =>
  value === "all" || row.state === value || (value === "draft" && row.state === "no_questions");
const { data: plan, stages, terms, stageId, termId, chosen: place, isHere, nameOf } = usePlanPlaces();
const dialog = useGuardedDialog(toRef(adding, "open"), () => !!adding.title.trim() || !!adding.place, busy);
function start() {
  Object.assign(adding, { open: true, title: "", place: "" });
  sectionId.value = "";
}
function placeLabel(row: Exam) {
  return [row.parent, ...row.nodeIds.map(nameOf)].filter(Boolean).join(" · ");
}
watch(
  () => auth.programId,
  () => {
    chosen.value = "";
    stageId.value = "";
    adding.open = false;
  },
);
const here = computed(() => data.value?.rows.filter((row) => !place.value || row.nodeIds.some(isHere)) ?? []);
const tabs = computed(() =>
  (["all", "waiting", "open", "draft"] as Tab[]).map((value) => ({
    value,
    label: t(`admin.exams.tab.${value}`),
    count: here.value.filter((row) => inTab(row, value)).length,
  })),
);
const rows = computed(() => here.value.filter((row) => inTab(row, tab.value)));
const current = computed(
  () => rows.value.find((row) => row.id === chosen.value && row.learners) ?? rows.value.find((row) => row.learners),
);
const TONES = {
  waiting: "gold",
  published: "ok",
  open: "info",
  closed: "off",
  no_questions: "clay",
  draft: "off",
} as const;
const columns = computed(() => [
  { key: "title", label: t("admin.exams.exam"), width: "37%" },
  { key: "learners", label: t("admin.exams.learners"), width: "19%" },
  { key: "state", label: t("admin.state") },
  { key: "go", width: "62px" },
]);
const learners = (row: Exam) =>
  row.learners ? t("admin.releases.of", { open: num(row.learners), total: num(data.value!.members) }) : num(0);

function show(row: Exam) {
  if (!row.learners) return navigateTo(`/admin/exams/${row.id}`);
  if (!large.value) return navigateTo(`/admin/exams/${row.id}/results`);
  chosen.value = row.id;
}

// Places a new exam can belong to.
const { data: subject } = useLoad<{ sections: Array<{ id: string; title: string }> }>(() =>
  adding.open && adding.kind === "section_quiz" && adding.place ? `/admin/subjects/${adding.place}` : null,
);
const sectionId = ref("");
watch(
  () => route.query.new,
  (create) => {
    if (create) {
      start();
      navigateTo({ query: { ...route.query, new: undefined } }, { replace: true });
    }
  },
  { immediate: true },
);
const places = computed(() => {
  if (adding.kind === "node_final")
    return (plan.value?.nodes ?? [])
      .filter((row) => !row.finalId && isHere(row.id))
      .map((row) => ({
        value: row.id,
        label: nameOf(row.id),
      }));
  const book = adding.kind === "book_exam";
  return [
    ...new Map(
      (plan.value?.items ?? [])
        .filter(
          (row) =>
            isHere(row.nodeId) &&
            (book ? row.bookId && !row.examId : row.subjectId && (adding.kind !== "subject_final" || !row.examId)),
        )
        .map((row) => [
          book ? row.bookId! : row.subjectId!,
          [row.title, nameOf(row.nodeId), row.teacher, row.sourceTitle].filter(Boolean).join(" · "),
        ]),
    ).entries(),
  ].map(([value, label]) => ({ value, label }));
});
watch(
  () => adding.kind,
  () => Object.assign(adding, { place: "", title: "" }),
);
watch(
  () => adding.place,
  () => (sectionId.value = ""),
);

async function add() {
  const owner = {
    subject_final: { subjectId: adding.place },
    section_quiz: { sectionId: sectionId.value },
    book_exam: { bookId: adding.place },
    node_final: { nodeId: adding.place },
  }[adding.kind];
  const made = await run(() =>
    api.post<{ id: string }>("/admin/exams", {
      kind: adding.kind,
      ...owner,
      title: adding.title.trim() || t(`admin.exams.kind.${adding.kind}`),
    }),
  );
  if (made) {
    adding.open = false;
    await navigateTo(`/admin/exams/${made.id}`);
  }
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.exams')" :text="$t('admin.exams.text')">
      <UiButton size="md" icon="plus" @click="start">{{ $t("admin.exams.new") }}</UiButton>
    </AdminHead>
    <AdminPlanSelects v-model:stage="stageId" v-model:term="termId" class="mb-4" :stages="stages" :terms="terms" />
    <AdminTabs v-model="tab" :tabs="tabs" />
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[436px] rounded-2xl" />
    <div v-else class="grid items-start gap-4 md:gap-6" :class="current && 'xl:grid-cols-[minmax(0,1fr)_392px]'">
      <AdminCard flush>
        <AdminTable tall :columns="columns" :rows="rows" opens :active="large ? current?.id : null" @open="show">
          <template #title="{ row }">
            <b class="block truncate text-[15px] font-semibold leading-6">{{ row.title }}</b>
            <span class="block truncate text-[12.5px] leading-5 text-mut">{{ placeLabel(row) }}</span>
          </template>
          <template #learners="{ row }">{{ learners(row) }}</template>
          <template #state="{ row }">
            <UiChip small :tone="TONES[row.state]">{{ $t(`admin.exams.state.${row.state}`) }}</UiChip>
          </template>
          <template #go><Icon name="lucide:chevron-left" class="ms-auto !block text-[19px] text-mut" /></template>
          <template #phone="{ row }">
            <b class="block text-[15px] font-semibold leading-6">{{ row.title }}</b>
            <span class="block text-[13px] leading-6 text-mut">{{ placeLabel(row) }}</span>
            <span class="mt-1.5 flex items-center justify-between text-[14px]">
              <UiChip small :tone="TONES[row.state]">{{ $t(`admin.exams.state.${row.state}`) }}</UiChip>
              {{ learners(row) }}
            </span>
          </template>
        </AdminTable>
        <UiEmpty v-if="!rows.length" icon="clipboard-check" :text="$t('admin.exams.empty')" />
      </AdminCard>
      <AdminExamResults v-if="current && large" :key="current.id" :exam-id="current.id" @done="refresh()" />
    </div>

    <UiDialog v-model="dialog" :title="$t('admin.exams.new')" :text="t('manage.examDraft')">
      <form class="space-y-4" @submit.prevent="add">
        <UiSelect
          v-model="adding.kind"
          small
          icon="clipboard-check"
          :label="$t('admin.questions.type')"
          :options="
            ['section_quiz', 'subject_final', 'book_exam', 'node_final'].map((value) => ({
              value,
              label: $t(`admin.exams.kind.${value}`),
            }))
          "
        />
        <UiSelect
          v-model="adding.place"
          small
          icon="book-open"
          :label="$t(`admin.exams.place.${adding.kind}`)"
          :options="[{ value: '', label: $t('admin.choose') }, ...places]"
        />
        <UiSelect
          v-if="adding.kind === 'section_quiz' && subject"
          v-model="sectionId"
          small
          icon="layers"
          :label="$t('admin.plan.section_name')"
          :options="[
            { value: '', label: $t('admin.choose') },
            ...subject.sections.map((row) => ({ value: row.id, label: row.title })),
          ]"
        />
        <p v-if="plan && !places.length" class="rounded-xl bg-wash p-3 text-[14px] text-acc">
          {{ t("manage.noExamPlaces") }}
        </p>
        <p v-if="adding.kind === 'section_quiz' && subject && !subject.sections.length" class="text-[14px] text-gold">
          {{ t("admin.releases.no_sections") }}
        </p>
        <UiInput
          v-model="adding.title"
          small
          icon="pencil"
          :maxlength="200"
          :label="$t('admin.name')"
          :placeholder="$t(`admin.exams.kind.${adding.kind}`)"
        />
        <div class="grid grid-cols-2 gap-2">
          <UiButton
            type="submit"
            size="form"
            :disabled="!adding.place || (adding.kind === 'section_quiz' && !sectionId)"
            :loading="busy"
          >
            {{ $t("admin.add") }}
          </UiButton>
          <UiButton size="form" variant="plain" @click="dialog = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
