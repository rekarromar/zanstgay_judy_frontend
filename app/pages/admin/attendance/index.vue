<script setup lang="ts">
import type { AttendanceOverview } from "~~/shared/types/attendance";

type Tab = "forms" | "report";
definePageMeta({ layout: "admin", middleware: "admin-auth", group: true });
const { t } = useI18n();
useHead({ title: () => t("attendance.title") });
const auth = useAdminAuthStore();
const { data, error, loading, refresh } = useLoad<AttendanceOverview>(useCohortPath("/attendance"));
const tab = ref<Tab>("forms");
const text = ref("");
const adding = ref(false);
const forms = computed(() => data.value?.forms ?? []);
const students = computed(() => data.value?.students ?? []);
const found = computed(() => students.value.filter((row) => row.name.includes(text.value.trim())));
const tabs = computed(() => [
  { value: "forms" as const, label: t("attendance.forms"), icon: "clipboard-list", count: forms.value.length },
  { value: "report" as const, label: t("attendance.report"), icon: "chart-column", count: students.value.length },
]);
const formColumns = computed(() => [
  { key: "title", label: t("attendance.name"), width: "32%" },
  { key: "day", label: t("attendance.day"), width: "22%" },
  { key: "came", label: t("attendance.status.present"), width: "26%" },
  { key: "state", label: t("attendance.link") },
]);
const reportColumns = computed(() => [
  { key: "name", label: t("admin.name"), width: "28%" },
  { key: "percent", label: t("attendance.title"), width: "28%" },
  ...MARKS.map((key) => ({ key, label: t(`attendance.status.${key}`) })),
]);
const came = (row: { present: number; late: number }) => row.present + row.late;

// The report with one column for each class, oldest first.
function sheet() {
  const order = forms.value.map((_, i) => i).reverse();
  downloadSheet(`${t("attendance.title")} - ${auth.cohort?.name}`, [
    [
      t("admin.name"),
      ...order.map((i) => `${forms.value[i]!.title} ${forms.value[i]!.day}`),
      ...MARKS.map((key) => t(`attendance.status.${key}`)),
      "%",
    ],
    ...students.value.map((row) => [
      row.name,
      ...order.map((i) => (row.statuses[i] ? t(`attendance.status.${row.statuses[i]}`) : "")),
      ...MARKS.map((key) => row[key]),
      row.percent,
    ]),
  ]);
}
</script>

<template>
  <div>
    <AdminHead :title="$t('attendance.title')" :text="$t('attendance.text')">
      <UiButton
        size="md"
        variant="plain"
        icon="file-text"
        :disabled="!forms.length"
        href="/admin/attendance/print"
        target="_blank"
      >
        PDF
      </UiButton>
      <UiButton size="md" variant="plain" icon="download" :disabled="!forms.length" @click="sheet">Excel</UiButton>
      <UiButton size="md" icon="plus" :disabled="!auth.cohortId || !students.length" @click="adding = true">
        {{ $t("attendance.new") }}
      </UiButton>
    </AdminHead>
    <AdminNoGroup v-if="!auth.cohortId" />
    <UiLoadError v-else-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[500px] rounded-2xl" />
    <AdminCard v-else-if="!students.length && !forms.length">
      <UiEmpty icon="map-pin" :text="$t('attendance.no_students')" />
    </AdminCard>
    <template v-else>
      <AdminTabs v-model="tab" :tabs="tabs" />
      <AdminCard v-if="tab === 'forms'" flush>
        <AdminTable
          v-if="forms.length"
          :columns="formColumns"
          :rows="forms"
          opens
          @open="navigateTo(`/admin/attendance/${$event.id}`)"
        >
          <template #title="{ row }">
            <NuxtLink :to="`/admin/attendance/${row.id}`" class="block truncate font-semibold" @click.stop>
              {{ row.title }}
            </NuxtLink>
          </template>
          <template #day="{ row }">{{ weekday(row.day) }}، {{ numericDate(row.day) }}</template>
          <template #came="{ row }">
            <span class="flex items-center gap-2">
              <UiProgressBar
                class="w-[110px] md:max-xl:w-16"
                :value="row.students ? (came(row) / row.students) * 100 : 0"
                :label="row.title"
              />
              <b class="text-[14px] font-semibold">
                {{ $t("attendance.of", { count: num(came(row)), total: num(row.students) }) }}
              </b>
            </span>
          </template>
          <template #state="{ row }">
            <UiChip small :tone="row.secondsLeft ? 'ok' : 'off'">
              {{ $t(row.secondsLeft ? "attendance.open" : "attendance.expired") }}
            </UiChip>
          </template>
          <template #phone="{ row }">
            <div class="flex items-center gap-3">
              <div class="min-w-0 flex-1">
                <NuxtLink :to="`/admin/attendance/${row.id}`" class="block truncate text-[15px] font-semibold">
                  {{ row.title }}
                </NuxtLink>
                <p class="text-[13px] text-mut">
                  {{ numericDate(row.day) }}،
                  {{ $t("attendance.of", { count: num(came(row)), total: num(row.students) }) }}
                </p>
              </div>
              <UiChip small :tone="row.secondsLeft ? 'ok' : 'off'">
                {{ $t(row.secondsLeft ? "attendance.open" : "attendance.expired") }}
              </UiChip>
            </div>
          </template>
        </AdminTable>
        <UiEmpty v-else icon="clipboard-list" :text="$t('attendance.no_forms')">
          <UiButton size="md" icon="plus" @click="adding = true">{{ $t("attendance.new") }}</UiButton>
        </UiEmpty>
      </AdminCard>
      <AdminCard v-else flush>
        <div class="border-b border-line px-4 py-3.5 md:px-[25px]">
          <UiInput
            v-model="text"
            small
            icon="search"
            class="md:w-[299px]"
            :placeholder="$t('admin.name')"
            :aria-label="$t('admin.find')"
          />
        </div>
        <AdminTable :columns="reportColumns" :rows="found" opens @open="navigateTo(`/admin/members/${$event.id}`)">
          <template #name="{ row }"><AdminPerson :name="row.name" /></template>
          <template #percent="{ row }">
            <span class="flex items-center gap-2">
              <UiProgressBar class="w-[130px] md:max-xl:w-16" :value="row.percent ?? 0" :label="row.name" />
              <b class="text-[14px] font-semibold">{{ row.percent === null ? "—" : percent(row.percent) }}</b>
            </span>
          </template>
          <template v-for="key in MARKS" :key="key" #[key]="{ row }">{{ num(row[key]) }}</template>
          <template #phone="{ row }">
            <div class="flex items-center gap-2">
              <AdminPerson
                class="flex-1"
                :name="row.name"
                :text="
                  $t('attendance.short', { present: num(row.present), late: num(row.late), absent: num(row.absent) })
                "
              />
              <b class="text-[15px]">{{ row.percent === null ? "—" : percent(row.percent) }}</b>
            </div>
          </template>
        </AdminTable>
        <UiEmpty v-if="!found.length" icon="users" :text="$t('admin.nothing_found')" />
      </AdminCard>
    </template>
    <AttendanceFormDialog v-model="adding" @saved="navigateTo(`/admin/attendance/${$event}`)" />
  </div>
</template>
