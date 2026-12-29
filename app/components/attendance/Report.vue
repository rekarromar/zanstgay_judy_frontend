<!-- <AttendanceReport :report="report" /> → numbers and every class of one student -->
<script setup lang="ts">
import type { AttendanceReport } from "~~/shared/types/attendance";

const { report } = defineProps<{ report: AttendanceReport }>();
</script>

<template>
  <div>
    <div class="flex items-center gap-3">
      <UiProgressBar class="flex-1" :value="report.percent ?? 0" :label="$t('attendance.title')" />
      <b class="text-[18px] font-bold">{{ report.percent === null ? "—" : percent(report.percent) }}</b>
    </div>
    <dl class="mt-4 grid grid-cols-4 gap-2 text-center">
      <div v-for="key in MARKS" :key="key" class="rounded-xl bg-sand px-1 py-2.5">
        <dd class="text-[20px] font-bold leading-7">{{ num(report[key]) }}</dd>
        <dt class="text-[13px] leading-5 text-mut">{{ $t(`attendance.status.${key}`) }}</dt>
      </div>
    </dl>
    <ul class="mt-3">
      <li
        v-for="row in report.rows"
        :key="row.id"
        class="flex items-center gap-3 border-b border-line py-3 last:border-0"
      >
        <div class="min-w-0 flex-1">
          <h3 class="text-[15px] font-semibold leading-6 [overflow-wrap:anywhere]">{{ row.title }}</h3>
          <p class="text-[14px] leading-[22px] text-mut">{{ weekday(row.day) }}، {{ longDate(row.day) }}</p>
        </div>
        <UiChip small :tone="ATTENDANCE_TONES[row.status]">{{ $t(`attendance.status.${row.status}`) }}</UiChip>
      </li>
    </ul>
    <p v-if="!report.rows.length" class="py-6 text-center text-[14px] text-mut">{{ $t("attendance.none") }}</p>
  </div>
</template>
