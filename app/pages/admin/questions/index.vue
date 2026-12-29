<script setup lang="ts">
import type { Question } from "~~/shared/types/admin";

const LIMIT = 20;
definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.questions") });
const api = useApi();
const auth = useAdminAuthStore();
const places = useQuestionBanks();
const { current: bank, all, ready, pathOf, refreshCounts } = places;
const text = ref(String(useRoute().query.q ?? ""));
const query = refDebounced(
  computed(() => text.value.trim()),
  300,
);
const page = ref(1);
const large = useMediaQuery("(width >= 768px)");
const editing = ref<string | null>(null);
const adding = ref(false);
const importing = ref(false);
const formDirty = ref(false);
const newDirty = ref(false);
const addDialog = useGuardedDialog(adding, () => newDirty.value);
watch(adding, () => (newDirty.value = false));

// A search looks in the whole program; without one the list is the chosen subject.
const owner = computed(() => {
  const [key = "", id = ""] = bank.value?.value.split(":") ?? [];
  return key ? { [key]: id } : undefined;
});
const { data, error, status, refresh } = useAsyncData(
  () => `questions:${auth.programId}:${query.value || bank.value?.value}:${page.value}`,
  async () => {
    if (!query.value && !owner.value) return null;
    const params = new URLSearchParams({
      ...(auth.programId && { programId: auth.programId }),
      ...(query.value ? { q: query.value } : owner.value),
      page: String(page.value),
      limit: String(LIMIT),
    });
    const answer = await api.page<{ rows: Question[] }>(`/admin/questions?${params}`);
    return { rows: answer.data.rows, total: answer.pagination?.totalItems ?? 0 };
  },
  { lazy: true },
);
const last = shallowRef(data.value);
watch(data, (value) => value && (last.value = value));
watch([() => bank.value?.value, query], () => {
  page.value = 1;
  editing.value = null;
});
// The address keeps the chosen subject, so going back returns to it.
watch(
  () => bank.value?.value,
  (value, before) => {
    if (before) text.value = "";
    if (value) navigateTo({ query: { bank: value } }, { replace: true });
  },
);

const current = computed(() => last.value?.rows.find((row) => row.id === editing.value) ?? last.value?.rows[0]);
const placeOf = (row: Question) => {
  const found = all.value.find((entry) => entry.value === bankKey(row));
  return found ? pathOf(found) : "";
};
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
  if (formDirty.value && row.id !== current.value?.id && !window.confirm(t("desk.discard"))) return;
  formDirty.value = false;
  editing.value = row.id;
}

async function done(removed?: boolean) {
  if (removed) editing.value = null;
  adding.value = false;
  await Promise.all([refresh(), refreshCounts()]);
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.questions')" :text="$t('admin.questions.help')">
      <div class="relative w-full md:w-[280px]">
        <Icon name="lucide:search" class="absolute start-3.5 top-1/2 -translate-y-1/2 text-[18px] text-mut" />
        <input
          v-model="text"
          type="search"
          class="h-[43px] w-full rounded-[10px] border border-field bg-card pe-3 ps-[42px] text-[14px] outline-none placeholder:text-mut focus:border-acc"
          :disabled="formDirty"
          :placeholder="$t('admin.questions.search')"
          :aria-label="$t('admin.questions.search')"
        />
      </div>
    </AdminHead>
    <UiLoadError v-if="error || places.error.value" :error="error || places.error.value" @retry="refresh()" />
    <UiSkeleton v-else-if="!ready || (bank && !last)" class="h-[480px] rounded-2xl" />
    <UiEmpty v-else-if="!bank || !last" icon="layers" :text="$t('admin.questions.no_plan')" />
    <template v-else>
      <fieldset v-if="!query" :disabled="formDirty" class="min-w-0">
        <AdminQuestionsPlaces :places="places" />
      </fieldset>
      <div class="grid items-start gap-4 md:gap-6" :class="current && 'xl:grid-cols-[minmax(0,1fr)_372px]'">
        <AdminCard
          flush
          :title="query ? $t('admin.questions.found') : bank.label"
          :text="$t('admin.questions_count', { count: num(last.total) })"
          :aria-busy="status === 'pending'"
        >
          <template v-if="!query" #side>
            <div class="flex flex-wrap gap-2">
              <UiButton size="md" icon="plus" :disabled="formDirty" @click="adding = true">
                {{ $t("admin.questions.new") }}
              </UiButton>
              <UiButton size="md" variant="plain" icon="upload" :disabled="formDirty" @click="importing = true">
                {{ $t("admin.questions.import") }}
              </UiButton>
            </div>
          </template>
          <AdminTable low :columns="columns" :rows="last.rows" opens :active="large ? current?.id : null" @open="show">
            <template #prompt="{ row }">
              <b class="block truncate font-semibold">{{ row.prompt }}</b>
              <span v-if="query" class="block truncate text-[13px] text-mut">{{ placeOf(row) }}</span>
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
                    {{ query ? placeOf(row) : `${$t(`admin.questions.kind.${row.kind}`)}، ${used(row)}` }}
                  </span>
                </div>
                <UiChip small :tone="TONES[row.difficulty]">{{ $t(`admin.level.${row.difficulty}`) }}</UiChip>
              </div>
            </template>
          </AdminTable>
          <UiEmpty
            v-if="!last.rows.length"
            icon="file-text"
            :text="$t(query ? 'admin.nothing_found' : 'admin.questions.empty_here')"
          />
          <AdminPager v-if="!formDirty" v-model="page" :limit="LIMIT" :total="last.total" />
        </AdminCard>
        <AdminCard v-if="current && (large || formDirty)" :title="$t('admin.questions.edit')">
          <AdminQuestionForm
            :key="current.id"
            class="mt-1"
            :question="current"
            @dirty="formDirty = $event"
            @done="done"
          />
        </AdminCard>
      </div>
      <UiDialog
        v-model="addDialog"
        :title="$t('admin.questions.new')"
        :text="$t('admin.questions.goes_to', { place: pathOf(bank) })"
      >
        <AdminQuestionForm :owner="owner" @dirty="newDirty = $event" @done="done" />
      </UiDialog>
      <AdminQuestionsImport v-model="importing" :bank="bank.value" :place="pathOf(bank)" @done="done()" />
    </template>
  </div>
</template>
