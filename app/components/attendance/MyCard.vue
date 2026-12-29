<!-- <AttendanceMyCard /> → own attendance in short, only for a learner who studies face to face -->
<script setup lang="ts">
import type { AttendanceReport } from "~~/shared/types/attendance";

const { data } = useLoad<AttendanceReport>("/me/attendance");
</script>

<template>
  <NuxtLink
    v-if="data && (data.inPerson || data.rows.length)"
    to="/attendance"
    class="group block rounded-2xl glass-card p-5 md:rounded-[20px] md:p-7"
  >
    <h2 class="flex items-center gap-2.5 text-h3 font-bold">
      <Icon name="lucide:calendar-check" class="text-[22px] text-acc" />
      <span class="flex-1 group-hover:underline">{{ $t("attendance.mine") }}</span>
      <Icon name="lucide:chevron-left" class="text-[18px] text-mut" />
    </h2>
    <div class="mt-4 flex items-center gap-3">
      <UiProgressBar class="flex-1" :value="data.percent ?? 0" :label="$t('attendance.mine')" />
      <b>{{ data.percent === null ? "—" : percent(data.percent) }}</b>
    </div>
    <p class="mt-2 text-[15px] leading-6 text-mut">
      {{ $t("attendance.short", { present: num(data.present), late: num(data.late), absent: num(data.absent) }) }}
    </p>
  </NuxtLink>
</template>
