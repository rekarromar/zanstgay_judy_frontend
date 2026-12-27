<!-- <AdminExamResults :exam-id="id" @done="refresh()" /> → numbers, chart and publishing of an exam in the chosen group -->
<script setup lang="ts">
interface Results {
  title: string;
  parent: string;
  passPercent: number;
  answered: number;
  passed: number;
  failed: number;
  bins: number[];
  waiting: boolean;
  rows: Array<{ enrollmentId: string; name: string; score: number; passed: boolean; attempts: number; held: boolean }>;
}

const { examId, names = false } = defineProps<{ examId: string; names?: boolean }>();
const emit = defineEmits<{ done: [] }>();
const { t } = useI18n();
const api = useApi();
const auth = useAdminAuthStore();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<Results>(() =>
  auth.cohortId ? `/admin/exams/${examId}/cohorts/${auth.cohortId}/results` : null,
);
const LABELS = [
  [0, 19],
  [20, 39],
  [40, 59],
  [60, 79],
  [80, 100],
];
const LIMIT = 10;
const page = ref(1);
const highest = computed(() => Math.max(1, ...(data.value?.bins ?? [])));

async function publish() {
  if (
    !(await run(
      () => api.post(`/admin/exams/${examId}/cohorts/${auth.cohortId}/publish-results`),
      t("admin.exams.published_done"),
    ))
  )
    return;
  await Promise.all([refresh(), auth.refresh()]);
  emit("done");
}
</script>

<template>
  <UiLoadError v-if="error" :error="error" @retry="refresh()" />
  <UiSkeleton v-else-if="loading" class="h-[534px] rounded-2xl" />
  <div v-else-if="data" class="space-y-4 md:space-y-6">
    <AdminCard :title="data.title" :text="data.parent">
      <dl class="mt-3 grid grid-cols-3 border-b border-line pb-3.5">
        <div v-for="key in ['answered', 'passed', 'failed'] as const" :key="key" class="flex flex-col-reverse">
          <dt class="text-[13px] leading-6 text-mut">{{ $t(`admin.exams.${key}`) }}</dt>
          <dd class="text-[25px] font-bold leading-10">{{ num(data[key]) }}</dd>
        </div>
      </dl>
      <h3 class="mt-3 text-[14px] font-semibold leading-6">{{ $t("admin.exams.by_score") }}</h3>
      <div class="mt-2 flex h-[128px] items-end gap-3 border-b border-line">
        <div v-for="(count, i) in data.bins" :key="i" class="flex h-full flex-1 flex-col items-center justify-end">
          <span class="text-[12.5px] font-semibold leading-6">{{ num(count) }}</span>
          <span
            class="w-6 rounded-t-[4px]"
            :class="LABELS[i]![1]! >= data.passPercent ? 'bg-pri' : 'bg-soft'"
            :style="{ height: `${Math.max(2, (count * 104) / highest)}px` }"
          />
        </div>
      </div>
      <div class="flex gap-3 text-center text-[12.5px] leading-6 text-mut" dir="rtl">
        <span v-for="[from, to] in LABELS" :key="from" class="flex-1">{{ num(from) }}–{{ num(to) }}</span>
      </div>
      <p class="mt-1.5 flex gap-5 text-[13px] leading-6 text-mut">
        <span class="flex items-center gap-2">
          <i class="size-3 rounded-[3px] bg-pri" />
          {{ $t("admin.exams.pass_from", { percent: percent(data.passPercent) }) }}
        </span>
        <span class="flex items-center gap-2">
          <i class="size-3 rounded-[3px] bg-soft" />
          {{ $t("admin.member.fail") }}
        </span>
      </p>
      <template v-if="data.waiting">
        <p class="mt-3 flex items-center gap-3 rounded-[10px] bg-goldbg px-3.5 py-3 text-[14px] leading-6">
          <Icon name="lucide:circle-alert" class="shrink-0 text-[19px] text-gold" />
          {{ $t("admin.exams.held_note") }}
        </p>
        <UiButton v-if="auth.can('manager')" size="form" block class="mt-4" :loading="busy" @click="publish">
          {{ $t("admin.exams.publish") }}
        </UiButton>
      </template>
      <div v-if="!names" class="mt-4 flex gap-2">
        <UiButton size="sm" variant="plain" :to="`/admin/exams/${examId}/results`">
          {{ $t("admin.exams.names") }}
        </UiButton>
        <UiButton size="sm" variant="plain" icon="settings-2" :to="`/admin/exams/${examId}`">
          {{ $t("admin.settings") }}
        </UiButton>
      </div>
    </AdminCard>
    <AdminCard v-if="names && data.rows.length" flush>
      <ul>
        <li
          v-for="row in data.rows.slice((page - 1) * LIMIT, page * LIMIT)"
          :key="row.enrollmentId"
          class="border-b border-line last:border-0"
        >
          <NuxtLink
            :to="`/admin/members/${row.enrollmentId}`"
            class="flex min-h-[61px] items-center gap-3 px-4 hover:bg-wash/50 md:px-[25px]"
          >
            <AdminPerson
              class="flex-1"
              :name="row.name"
              :text="$t('admin.exams.tries', { count: num(row.attempts) })"
            />
            <b class="text-[15px] font-semibold">{{ percent(row.score) }}</b>
            <UiChip small :tone="row.passed ? 'ok' : 'clay'">
              {{ $t(row.passed ? "admin.member.pass" : "admin.member.fail") }}
            </UiChip>
          </NuxtLink>
        </li>
      </ul>
      <AdminPager v-if="data.rows.length > LIMIT" v-model="page" :limit="LIMIT" :total="data.rows.length" />
    </AdminCard>
  </div>
</template>
