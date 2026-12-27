<script setup lang="ts">
interface Picked {
  id: string;
  prompt: string;
  difficulty: string;
}
interface Rules {
  title: string;
  durationMinutes: number | null;
  passPercent: number | null;
  maxAttempts: number | null;
  questionCount: number | null;
  drawMode: "pick" | "random";
  holdResults: boolean;
  showReview: boolean;
  requirePass: boolean;
  shuffle: boolean;
}
interface Exam extends Rules {
  id: string;
  kind: string;
  isPublished: boolean;
  parent: string;
  bank: number;
  bankOf: Record<string, string | null>;
  questions: Picked[];
  cohort: { opensAt: string | null; closesAt: string | null; lessonsRequiredFor: "none" | "online" | "all" } | null;
}

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager", group: true });
const { t } = useI18n();
const auth = useAdminAuthStore();
const api = useApi();
const { run, busy } = useAction();
const id = useRoute().params.id as string;
const { data, error, loading, refresh } = useLoad<Exam>(
  () => `/admin/exams/${id}${auth.cohortId ? `?cohortId=${auth.cohortId}` : ""}`,
);
useHead({ title: () => data.value?.title ?? t("admin.menu.exams") });
const rules = reactive<Rules>({
  title: "",
  durationMinutes: null,
  passPercent: null,
  maxAttempts: null,
  questionCount: null,
  drawMode: "pick",
  holdResults: false,
  showReview: false,
  requirePass: false,
  shuffle: false,
});
const dates = reactive({ opensAt: "", closesAt: "", lessonsRequiredFor: "online" as "none" | "online" | "all" });
const questions = ref<Picked[]>([]);
const dialog = ref<"bank" | "preview" | "remove" | null>(null);
const bankText = ref("");
const show = (name: "bank" | "preview" | "remove") =>
  computed({ get: () => dialog.value === name, set: (on) => (dialog.value = on ? name : null) });
const picking = show("bank");
const preview = show("preview");
const removing = show("remove");
const local = (value: string | null | undefined) => {
  const { day, time } = fromMoment(value);
  return day && `${day}T${time}`;
};
const moment = (value: string) => (value ? toMoment(value.slice(0, 10), value.slice(11, 16)) : null);

watch(
  data,
  (row) => {
    if (!row) return;
    for (const key of Object.keys(rules) as Array<keyof Rules>) Object.assign(rules, { [key]: row[key] });
    Object.assign(dates, {
      opensAt: local(row.cohort?.opensAt),
      closesAt: local(row.cohort?.closesAt),
      lessonsRequiredFor: row.cohort?.lessonsRequiredFor ?? "online",
    });
    questions.value = [...row.questions];
  },
  { immediate: true },
);

const bankQuery = computed(() =>
  new URLSearchParams(
    Object.entries(data.value?.bankOf ?? {}).filter((row): row is [string, string] => !!row[1]),
  ).toString(),
);
const { data: bank } = useLoad<{ rows: Picked[] }>(() =>
  picking.value && bankQuery.value ? `/admin/questions?${bankQuery.value}&limit=200` : null,
);
const found = computed(() => bank.value?.rows.filter((row) => row.prompt.includes(bankText.value.trim())) ?? []);
const has = (question: Picked) => questions.value.some((row) => row.id === question.id);
const pick = (question: Picked, on?: boolean) =>
  (questions.value = on
    ? [...questions.value, { id: question.id, prompt: question.prompt, difficulty: question.difficulty }]
    : questions.value.filter((row) => row.id !== question.id));

const OPTIONS = ["holdResults", "showReview", "requirePass", "shuffle"] as const;
const LEVELS = { easy: "ok", medium: "gold", hard: "clay" } as const;

// Rules, questions and the dates of this group are saved together.
async function save(isPublished = data.value!.isPublished) {
  const done = await run(async () => {
    if (rules.drawMode === "pick")
      await api.put(`/admin/exams/${id}/questions`, {
        questionIds: questions.value.map((row) => row.id),
        cohortId: null,
      });
    await api.patch(`/admin/exams/${id}`, {
      ...rules,
      title: rules.title.trim(),
      durationMinutes: rules.durationMinutes ?? undefined,
      maxAttempts: rules.maxAttempts || 1,
      passPercent: rules.passPercent ?? 0,
      questionCount: Math.max(1, rules.drawMode === "pick" ? questions.value.length : (rules.questionCount ?? 1)),
      isPublished,
    });
    if (auth.cohortId)
      await api.put(`/admin/exams/${id}/cohorts/${auth.cohortId}`, {
        opensAt: moment(dates.opensAt),
        closesAt: moment(dates.closesAt),
        lessonsRequiredFor: dates.lessonsRequiredFor,
      });
  }, t("common.saved"));
  if (done) await refresh();
}

async function remove() {
  if (await run(() => api.delete(`/admin/exams/${id}`), t("admin.deleted"))) await navigateTo("/admin/exams");
}
</script>

<template>
  <div>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <div v-else-if="loading || !data" class="space-y-6">
      <UiSkeleton class="h-20 w-80" />
      <UiSkeleton class="h-[600px] rounded-2xl" />
    </div>
    <template v-else>
      <AdminHead :title="data.title" :text="data.parent" back="/admin/exams" :back-text="$t('admin.menu.exams')">
        <UiButton size="md" variant="plain" icon="eye" @click="preview = true">{{ $t("admin.as_learner") }}</UiButton>
        <UiButton v-if="!data.isPublished" size="md" variant="plain" icon="globe" :disabled="busy" @click="save(true)">
          {{ $t("admin.publish") }}
        </UiButton>
        <UiButton size="md" icon="check" :loading="busy" @click="save()">{{ $t("common.save") }}</UiButton>
      </AdminHead>
      <div class="grid items-start gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_352px]">
        <AdminCard :title="$t('admin.exams.rules')">
          <div class="mt-2 grid gap-4 md:grid-cols-2">
            <UiInput
              v-model="rules.durationMinutes"
              small
              type="number"
              icon="clock"
              :max="600"
              :label="$t('admin.exams.time')"
            />
            <UiInput
              v-model="rules.passPercent"
              small
              percent
              type="number"
              icon="award"
              :max="100"
              :label="$t('admin.exams.pass')"
            />
            <UiInput
              v-model="rules.maxAttempts"
              small
              type="number"
              icon="layers"
              :max="20"
              :label="$t('admin.exams.attempts')"
            />
            <UiInput
              v-if="rules.drawMode === 'random'"
              v-model="rules.questionCount"
              small
              type="number"
              icon="file-text"
              :max="200"
              :label="$t('admin.exams.count')"
            />
            <UiInput
              v-else
              :model-value="questions.length"
              small
              type="number"
              disabled
              class="[&_input]:!opacity-100"
              icon="file-text"
              :label="$t('admin.exams.count')"
            />
          </div>
        </AdminCard>
        <AdminCard :title="$t('admin.exams.for_group')">
          <p v-if="!auth.cohort" class="mt-2 text-[14px] text-mut">{{ $t("admin.no_group_yet") }}</p>
          <div v-else class="mt-2 space-y-4">
            <UiDate
              v-model="dates.opensAt"
              small
              moment
              :label="$t('admin.exams.opens')"
              :placeholder="$t('admin.exams.with_lesson')"
            />
            <UiDate
              v-model="dates.closesAt"
              small
              moment
              :min="dates.opensAt"
              :label="$t('admin.exams.closes')"
              :placeholder="$t('admin.exams.never')"
            />
          </div>
        </AdminCard>
        <AdminCard flush>
          <header class="flex flex-wrap items-center gap-3 px-4 py-3.5 md:px-[25px]">
            <div class="min-w-0 flex-1">
              <h2 class="text-[18px] font-bold leading-[29px]">{{ $t("admin.menu.questions") }}</h2>
              <p class="text-[14px] leading-6 text-mut">
                {{
                  rules.drawMode === "random"
                    ? $t("admin.exams.random", { count: num(rules.questionCount ?? 0), all: num(data.bank) })
                    : $t("admin.exams.chosen", { count: num(questions.length), all: num(data.bank) })
                }}
              </p>
            </div>
            <UiButton v-if="rules.drawMode === 'pick'" size="sm" variant="plain" icon="plus" @click="picking = true">
              {{ $t("admin.exams.from_bank") }}
            </UiButton>
          </header>
          <ul v-if="rules.drawMode === 'pick'">
            <li
              v-for="(row, i) in questions"
              :key="row.id"
              :data-sort="i"
              class="flex min-h-[51px] items-center gap-3 border-t border-line px-4 py-2 text-[14.5px] md:px-[25px]"
            >
              <AdminGrip
                :index="i"
                :label="row.prompt"
                @move="(from, to) => (questions = moved(questions, from, to))"
              />
              <span class="w-4 text-center font-semibold text-mut">{{ num(i + 1) }}</span>
              <b class="min-w-0 flex-1 font-semibold">{{ row.prompt }}</b>
              <button
                type="button"
                class="grid size-8 place-items-center text-mut hover:text-clay"
                :aria-label="$t('admin.delete')"
                @click="pick(row, false)"
              >
                <Icon name="lucide:x" class="text-[18px]" />
              </button>
            </li>
          </ul>
          <UiEmpty
            v-if="rules.drawMode === 'pick' && !questions.length"
            icon="file-text"
            :text="$t('admin.exams.no_questions')"
          />
        </AdminCard>
        <AdminCard :title="$t('admin.exams.options')">
          <ul class="mt-1">
            <li v-for="key in OPTIONS" :key="key" class="flex items-center gap-3 border-b border-line py-[11px]">
              <div class="min-w-0 flex-1">
                <h3 class="text-[14px] font-semibold leading-6">{{ $t(`admin.exams.option.${key}`) }}</h3>
                <p class="text-[13px] leading-[22px] text-mut">{{ $t(`admin.exams.option_text.${key}`) }}</p>
              </div>
              <UiSwitch v-model="rules[key]" small :label="$t(`admin.exams.option.${key}`)" />
            </li>
          </ul>
          <details class="group pt-3 text-[14px]">
            <summary class="flex list-none items-center justify-between font-semibold text-acc">
              {{ $t("admin.menu.more") }}
              <Icon name="lucide:chevron-down" class="text-[17px] group-open:rotate-180" />
            </summary>
            <div class="mt-3 space-y-4">
              <UiInput v-model="rules.title" small icon="pencil" :maxlength="200" :label="$t('admin.name')" />
              <UiSelect
                v-model="rules.drawMode"
                small
                icon="list"
                :label="$t('admin.exams.draw')"
                :options="[
                  { value: 'pick', label: $t('admin.exams.draw_pick') },
                  { value: 'random', label: $t('admin.exams.draw_random') },
                ]"
              />
              <UiSelect
                v-if="auth.cohort"
                v-model="dates.lessonsRequiredFor"
                small
                icon="play"
                :label="$t('admin.exams.lessons_first')"
                :options="
                  (['none', 'online', 'all'] as const).map((value) => ({
                    value,
                    label: $t(`admin.exams.lessons.${value}`),
                  }))
                "
              />
              <div class="flex gap-2">
                <UiButton v-if="data.isPublished" size="sm" variant="plain" :disabled="busy" @click="save(false)">
                  {{ $t("admin.make_draft") }}
                </UiButton>
                <UiButton size="sm" variant="danger" @click="removing = true">{{ $t("admin.exams.remove") }}</UiButton>
              </div>
            </div>
          </details>
        </AdminCard>
      </div>

      <UiDialog
        v-model="picking"
        wide
        :title="$t('admin.exams.from_bank')"
        :text="$t('admin.exams.chosen', { count: num(questions.length), all: num(data.bank) })"
      >
        <UiInput v-model="bankText" small icon="search" :placeholder="$t('admin.questions.search')" />
        <ul class="mt-3 max-h-[46dvh] overflow-y-auto">
          <li v-for="row in found" :key="row.id">
            <label class="flex min-h-[50px] cursor-pointer items-center gap-3 border-b border-line py-2 text-[14.5px]">
              <AdminCheck :model-value="has(row)" :label="row.prompt" @update:model-value="pick(row, $event)" />
              <span class="min-w-0 flex-1 font-semibold">{{ row.prompt }}</span>
              <UiChip small :tone="LEVELS[row.difficulty as 'easy']">{{ $t(`admin.level.${row.difficulty}`) }}</UiChip>
            </label>
          </li>
        </ul>
        <UiEmpty v-if="bank && !found.length" icon="file-text" :text="$t('admin.questions.empty')" />
        <template #foot>
          <UiButton size="form" @click="picking = false">{{ $t("admin.done") }}</UiButton>
          <UiButton
            size="form"
            variant="plain"
            icon="plus"
            :to="`/admin/questions?bank=${bankQuery.replace('=', ':')}`"
          >
            {{ $t("admin.questions.new") }}
          </UiButton>
        </template>
      </UiDialog>
      <UiDialog v-model="preview" :title="data.title" :text="data.parent">
        <ul class="grid grid-cols-2 gap-2 text-[14px]">
          <li
            v-for="[label, value] in [
              [$t('admin.exams.time'), num(rules.durationMinutes ?? 0)],
              [$t('admin.exams.pass'), percent(rules.passPercent ?? 0)],
              [$t('admin.exams.attempts'), num(rules.maxAttempts ?? 1)],
              [$t('admin.exams.count'), num(rules.drawMode === 'pick' ? questions.length : (rules.questionCount ?? 0))],
            ]"
            :key="label"
            class="rounded-[10px] bg-wash px-3.5 py-2.5"
          >
            <span class="block text-mut">{{ label }}</span>
            <b class="text-[17px]">{{ value }}</b>
          </li>
        </ul>
        <ol class="mt-4">
          <li
            v-for="(row, i) in questions"
            :key="row.id"
            class="border-b border-line py-2.5 text-[15px] font-semibold last:border-0"
          >
            {{ num(i + 1) }}. {{ row.prompt }}
          </li>
        </ol>
      </UiDialog>
      <AdminConfirm
        v-model="removing"
        :title="$t('admin.exams.remove')"
        :text="$t('admin.exams.remove_text', { name: data.title })"
        :action="$t('admin.delete')"
        :busy="busy"
        @confirm="remove"
      />
    </template>
  </div>
</template>
