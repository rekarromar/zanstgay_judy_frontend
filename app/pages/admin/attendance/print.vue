<!-- The report on paper. The print window of the browser saves it as PDF. -->
<script setup lang="ts">
import type { AttendanceOverview, AttendanceStatus } from "~~/shared/types/attendance";

definePageMeta({ layout: false, middleware: "admin-auth" });
const { t } = useI18n();
const auth = useAdminAuthStore();
const { data, error, refresh } = useLoad<AttendanceOverview>(useCohortPath("/attendance"));
// The name of the page becomes the name of the file.
useHead({
  title: () => `${t("attendance.report_title")} - ${auth.cohort?.name ?? ""} - ${localDay()}`,
  htmlAttrs: { style: "background:#fff" },
  bodyAttrs: { style: "background:#fff" },
});
const SIGNS: Record<AttendanceStatus, string> = { present: "✓", late: "د", excused: "م", absent: "✕", waiting: "…" };
const COLORS: Record<AttendanceStatus, string> = {
  present: "text-[#3f6235]",
  late: "text-[#8a5a16]",
  excused: "text-[#3a5574]",
  absent: "text-[#a13a1e]",
  waiting: "text-[#665f56]",
};
const COLUMNS = 10;

// Classes from the oldest, some on each table, so the names stay readable.
const tables = computed(() => {
  const order = (data.value?.forms ?? []).map((form, index) => ({ ...form, index })).reverse();
  return Array.from({ length: Math.ceil(order.length / COLUMNS) }, (_, i) =>
    order.slice(i * COLUMNS, (i + 1) * COLUMNS),
  );
});
const average = computed(() => {
  const known = (data.value?.students ?? []).flatMap((row) => (row.percent === null ? [] : [row.percent]));
  return known.length ? percent(known.reduce((sum, value) => sum + value, 0) / known.length) : "—";
});
const days = computed(() => {
  const list = (data.value?.forms ?? []).map((form) => form.day);
  return list.length ? `${numericDate(list.at(-1)!)} - ${numericDate(list[0]!)}` : "";
});
const print = () => window.print();

// Open the window by itself, once the names and fonts are on the page.
onMounted(async () => {
  await until(data).toBeTruthy();
  await nextTick();
  await document.fonts.ready;
  setTimeout(print, 400);
});
</script>

<template>
  <main class="sheet mx-auto max-w-[800px] p-8 text-[#2f2c28] print:max-w-none print:p-0">
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <template v-else-if="data">
      <div class="mb-6 flex justify-end print:hidden">
        <button type="button" class="rounded-[10px] bg-[#3a5574] px-5 py-2.5 font-semibold text-white" @click="print">
          {{ $t("attendance.save_pdf") }}
        </button>
      </div>
      <header class="flex items-center gap-5 border-b-2 border-[#3a5574] pb-4">
        <img src="/art/judi-logo.svg" alt="" class="w-20" />
        <div class="flex-1">
          <h1 class="text-[24px] font-bold leading-9">{{ $t("attendance.report_title") }}</h1>
          <p class="text-[15px]">{{ auth.program?.title }}، {{ auth.cohort?.name }}</p>
        </div>
        <p class="text-end text-[13px] leading-6">
          {{ $t("attendance.period") }}:
          <bdi>{{ days }}</bdi>
          <br />
          {{ $t("attendance.printed") }}: {{ numericDate(new Date()) }}
        </p>
      </header>
      <dl class="mt-4 grid grid-cols-3 gap-3 text-center">
        <div
          v-for="[label, value] in [
            [$t('attendance.students'), num(data.students.length)],
            [$t('attendance.classes'), num(data.forms.length)],
            [$t('attendance.average'), average],
          ]"
          :key="label"
          class="rounded-lg border border-[#dfdcd5] py-2"
        >
          <dt class="text-[13px]">{{ label }}</dt>
          <dd class="text-[20px] font-bold">{{ value }}</dd>
        </div>
      </dl>

      <h2 class="mb-2 mt-6 text-[17px] font-bold">{{ $t("attendance.by_student") }}</h2>
      <table>
        <thead>
          <tr>
            <th class="w-8">#</th>
            <th class="name">{{ $t("admin.name") }}</th>
            <th v-for="key in MARKS" :key="key">{{ $t(`attendance.status.${key}`) }}</th>
            <th>{{ $t("attendance.rate") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in data.students" :key="row.id">
            <td>{{ num(i + 1) }}</td>
            <td class="name">{{ row.name }}</td>
            <td v-for="key in MARKS" :key="key">{{ num(row[key]) }}</td>
            <td class="font-bold">{{ row.percent === null ? "—" : percent(row.percent) }}</td>
          </tr>
        </tbody>
      </table>

      <section v-for="(forms, i) in tables" :key="i" class="mt-7">
        <h2 class="mb-2 text-[17px] font-bold">{{ $t("attendance.by_class") }}</h2>
        <table>
          <thead>
            <tr>
              <th class="name">{{ $t("admin.name") }}</th>
              <th v-for="form in forms" :key="form.id">
                {{ form.title }}
                <span class="block text-[11px] font-normal">{{ numericDate(form.day) }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in data.students" :key="row.id">
              <td class="name">{{ row.name }}</td>
              <td v-for="form in forms" :key="form.id">
                <b v-if="row.statuses[form.index]" :class="COLORS[row.statuses[form.index]!]">
                  {{ SIGNS[row.statuses[form.index]!] }}
                </b>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
      <p v-if="tables.length" class="mt-3 text-[13px]">
        <span v-for="key in MARKS" :key="key" class="me-5">
          <b :class="COLORS[key]">{{ SIGNS[key] }}</b>
          {{ $t(`attendance.status.${key}`) }}
        </span>
      </p>
    </template>
  </main>
</template>

<style scoped>
@page {
  size: A4;
  margin: 14mm;
}
.sheet {
  print-color-adjust: exact;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
th,
td {
  border: 1px solid #dfdcd5;
  padding: 3px 5px;
  text-align: center;
}
th {
  background: #ebeff3;
  font-weight: 700;
}
.name {
  text-align: start;
}
tr {
  break-inside: avoid;
}
</style>
