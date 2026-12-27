<script setup lang="ts">
import type { Question } from "~~/shared/types/admin";

const LIMIT = 20;
definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.questions") });
const api = useApi();
const route = useRoute();
const { run, busy } = useAction();
const { data: subjects } = useLoad<Array<{ id: string; title: string; field: string }>>("/admin/subjects");
const { data: books } = useLoad<Array<{ id: string; title: string }>>("/admin/books");
// The bank is a subject or a book: "subjectId:<id>".
const bank = ref(String(route.query.bank ?? ""));
const owner = computed(() =>
  bank.value ? (Object.fromEntries([bank.value.split(":")]) as Record<string, string>) : undefined,
);
const text = ref(String(route.query.q ?? ""));
const query = refDebounced(text, 300);
const page = ref(1);
const large = useMediaQuery("(width >= 768px)");
const editing = ref<string | "new" | null>(null);
const adding = ref(false);
const importing = ref(false);
const lines = ref("");
const { stages, terms, items, stageId, termId, chosen: place, isHere } = usePlanPlaces();
// Subjects and books of the chosen stage and term.
const here = computed(() => {
  const rows = items.value.filter((row) => isHere(row.nodeId));
  return new Set(rows.flatMap((row) => [row.subjectId, row.bookId, row.sourceId]));
});
const inPlace = (row: { id: string }) => !place.value || here.value.has(row.id);
const banks = computed(() => [
  { value: "", label: t("admin.questions.all") },
  ...(subjects.value ?? []).filter(inPlace).map((row) => ({ value: `subjectId:${row.id}`, label: row.title })),
  ...(books.value ?? []).filter(inPlace).map((row) => ({
    value: `bookId:${row.id}`,
    label: `${t("admin.questions.book")}: ${row.title}`,
  })),
]);
const field = computed(() => subjects.value?.find((row) => bank.value.endsWith(row.id))?.field);

const { data, error, status, refresh } = useAsyncData(
  () => `questions:${place.value}:${bank.value}:${query.value}:${page.value}`,
  async () => {
    const params = new URLSearchParams({
      ...owner.value,
      ...(place.value && { place: place.value }),
      ...(query.value.trim() && { q: query.value.trim() }),
      page: String(page.value),
      limit: String(LIMIT),
    });
    const answer = await api.page<{ bank: { subjects: number; questions: number }; rows: Question[] }>(
      `/admin/questions?${params}`,
    );
    return { ...answer.data, total: answer.pagination?.totalItems ?? 0 };
  },
  { lazy: true },
);
const last = shallowRef(data.value);
watch(data, (value) => value && (last.value = value));
watch([bank, query, place], () => (page.value = 1));
watch(place, () => {
  if (!banks.value.some((row) => row.value === bank.value)) bank.value = "";
});
const current = computed(
  () =>
    last.value?.rows.find((row) => row.id === editing.value) ?? (editing.value === "new" ? null : last.value?.rows[0]),
);
const TONES = { easy: "ok", medium: "gold", hard: "clay" } as const;
const columns = computed(() => [
  { key: "prompt", label: t("admin.questions.question") },
  { key: "kind", label: t("admin.questions.type"), width: "17%" },
  { key: "level", label: t("admin.questions.level"), width: "13%" },
  { key: "used", label: t("admin.questions.used"), width: "18%", wide: true },
  { key: "go", width: "60px" },
]);
const used = (row: Question) =>
  row.exams ? t("admin.questions.exams", { count: num(row.exams) }) : t("admin.questions.unused");

function show(row: Question) {
  if (!large.value) return navigateTo(`/admin/questions/${row.id}`);
  editing.value = row.id;
}

// A new question needs a bank first.
function openNew() {
  if (!bank.value) bank.value = banks.value[1]?.value ?? "";
  adding.value = true;
}

// Each question is a line, its answers are the next lines; the right one starts with *.
const parsed = computed(() =>
  lines.value
    .trim()
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    )
    .filter((block) => block.length)
    .map(([prompt, ...answers]) => ({
      prompt,
      options: answers.map((answer) => ({ label: answer.replace(/^\*\s*/, ""), isCorrect: answer.startsWith("*") })),
    })),
);
const bad = computed(() =>
  parsed.value.findIndex(
    (row) => row.options.length < 2 || row.options.filter((option) => option.isCorrect).length !== 1,
  ),
);

async function send() {
  if (
    !(await run(
      () => api.post("/admin/questions/import", { ...owner.value, questions: parsed.value }),
      t("admin.questions.imported", { count: num(parsed.value.length) }),
    ))
  )
    return;
  lines.value = "";
  importing.value = false;
  await refresh();
}

async function done(removed?: boolean) {
  if (removed) editing.value = null;
  adding.value = false;
  await refresh();
}
</script>

<template>
  <div>
    <AdminHead
      :title="$t('admin.menu.questions')"
      :text="
        last ? $t('admin.questions.text', { count: num(last.bank.questions), subjects: num(last.bank.subjects) }) : ''
      "
    >
      <UiButton
        size="md"
        variant="plain"
        icon="upload"
        @click="
          bank ||= banks[1]?.value ?? '';
          importing = true;
        "
      >
        {{ $t("admin.questions.import") }}
      </UiButton>
      <UiButton size="md" icon="plus" @click="openNew">{{ $t("admin.questions.new") }}</UiButton>
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="!last" class="h-[480px] rounded-2xl" />
    <div v-else class="grid items-start gap-4 md:gap-6" :class="current && 'xl:grid-cols-[minmax(0,1fr)_372px]'">
      <AdminCard flush :aria-busy="status === 'pending'">
        <div class="flex flex-wrap items-center gap-3.5 border-b border-line px-4 py-3.5 md:px-[25px]">
          <AdminPlanSelects v-model:stage="stageId" v-model:term="termId" :stages="stages" :terms="terms" />
          <div class="relative w-full md:w-[240px]">
            <Icon name="lucide:search" class="absolute start-3.5 top-1/2 -translate-y-1/2 text-[18px] text-mut" />
            <input
              v-model="text"
              type="search"
              class="h-[43px] w-full rounded-[10px] border border-field bg-card pe-3 ps-[42px] text-[14px] outline-none placeholder:text-mut focus:border-acc"
              :placeholder="$t('admin.questions.search')"
              :aria-label="$t('admin.questions.search')"
            />
          </div>
          <div class="relative w-full md:w-[210px]">
            <UiStar
              v-if="field"
              :size="15"
              :color="fieldColor(field)"
              class="pointer-events-none absolute start-3.5 top-1/2 z-10 -translate-y-1/2"
            />
            <UiSelect
              v-model="bank"
              small
              :options="banks"
              :class="['[&_select]:!h-[43px] [&_select]:!text-[14px]', field && '[&_select]:!ps-10']"
            />
          </div>
        </div>
        <AdminTable low :columns="columns" :rows="last.rows" opens :active="large ? current?.id : null" @open="show">
          <template #prompt="{ row }">
            <b class="block truncate font-semibold">{{ row.prompt }}</b>
          </template>
          <template #kind="{ row }">{{ $t(`admin.questions.kind.${row.kind}`) }}</template>
          <template #level="{ row }">
            <UiChip small :tone="TONES[row.difficulty]">{{ $t(`admin.level.${row.difficulty}`) }}</UiChip>
          </template>
          <template #used="{ row }">{{ used(row) }}</template>
          <template #go><Icon name="lucide:pencil" class="ms-auto !block text-[18px] text-acc" /></template>
          <template #phone="{ row }">
            <div class="flex items-center gap-2">
              <div class="min-w-0 flex-1">
                <b class="block text-[15px] font-semibold leading-6">{{ row.prompt }}</b>
                <span class="text-[14px] leading-6 text-mut">
                  {{ $t(`admin.questions.kind.${row.kind}`) }}، {{ used(row) }}
                </span>
              </div>
              <UiChip small :tone="TONES[row.difficulty]">{{ $t(`admin.level.${row.difficulty}`) }}</UiChip>
            </div>
          </template>
        </AdminTable>
        <UiEmpty
          v-if="!last.rows.length"
          icon="file-text"
          :text="$t(query ? 'admin.nothing_found' : 'admin.questions.empty')"
        />
        <AdminPager v-model="page" :limit="LIMIT" :total="last.total" />
      </AdminCard>
      <AdminCard v-if="current && large" :title="$t('admin.questions.edit')">
        <AdminQuestionForm :key="current.id" class="mt-1" :question="current" @done="done" />
      </AdminCard>
    </div>

    <UiDialog v-model="adding" :title="$t('admin.questions.new')">
      <UiSelect
        v-model="bank"
        small
        icon="book-open"
        class="mb-3"
        :label="$t('admin.questions.bank')"
        :options="banks.slice(1)"
      />
      <AdminQuestionForm :owner="owner" @done="done" />
    </UiDialog>
    <UiDialog v-model="importing" :title="$t('admin.questions.import')" :text="$t('admin.questions.import_text')">
      <form class="space-y-4" @submit.prevent="send">
        <UiSelect v-model="bank" small icon="book-open" :label="$t('admin.questions.bank')" :options="banks.slice(1)" />
        <UiInput
          v-model="lines"
          small
          :rows="9"
          :label="$t('admin.menu.questions')"
          :placeholder="$t('admin.questions.import_hint')"
        />
        <p v-if="parsed.length" class="text-[14px]" :class="bad >= 0 ? 'text-clay' : 'text-mut'">
          {{
            bad >= 0
              ? $t("admin.questions.import_bad", { number: num(bad + 1) })
              : $t("admin.questions_count", { count: num(parsed.length) })
          }}
        </p>
        <div class="grid grid-cols-2 gap-2">
          <UiButton
            type="submit"
            size="form"
            icon="upload"
            :disabled="!parsed.length || bad >= 0 || !bank"
            :loading="busy"
          >
            {{ $t("admin.questions.import") }}
          </UiButton>
          <UiButton size="form" variant="plain" @click="importing = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
