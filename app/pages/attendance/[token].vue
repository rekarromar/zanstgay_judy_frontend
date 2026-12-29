<script setup lang="ts">
import type { AttendanceEntry } from "~~/shared/types/attendance";

definePageMeta({ layout: "app", middleware: "user-auth" });
const { t } = useI18n();
useHead({ title: () => t("attendance.title") });
const api = useApi();
const errorText = useErrorText();
const { run, busy } = useAction();
const path = `/attendance/${encodeURIComponent(useRoute().params.token as string)}`;
const { data, error, loading, refresh } = useLoad<AttendanceEntry>(path);
const left = useCountdown(() => data.value?.secondsLeft);
const code = computed(() => (error.value ? apiCode(error.value) : ""));
const refused = computed(() => code.value.startsWith("attendance_"));

async function enter() {
  const saved = await run(() => api.post<AttendanceEntry>(path));
  if (saved) data.value = saved;
  // The link may have ended meanwhile.
  else await refresh();
}
</script>

<template>
  <div class="wrap flex flex-1 flex-col justify-center py-6">
    <UiSkeleton v-if="loading" class="mx-auto h-[380px] w-full max-w-[560px] !rounded-[20px]" />
    <UiMessage
      v-else-if="refused || (data && !data.status && !left)"
      tone="clay"
      :icon="refused && code !== 'attendance_expired' ? 'user-x' : 'timer-off'"
      :title="$t(refused && code !== 'attendance_expired' ? 'attendance.not_yours' : 'attendance.link_expired')"
      :text="refused ? errorText(error) : $t('errors.attendance_expired')"
    >
      <UiButton variant="plain" to="/attendance">{{ $t("attendance.mine") }}</UiButton>
    </UiMessage>
    <UiLoadError v-else-if="error || !data" :error="error" @retry="refresh()" />
    <UiMessage
      v-else-if="data.status"
      :tone="data.status === 'absent' ? 'clay' : 'green'"
      :icon="data.status === 'absent' ? 'x' : 'check'"
      :title="$t(`attendance.saved.${data.status}`)"
      :text="`${data.title}، ${weekday(data.day)} ${longDate(data.day)}`"
    >
      <UiButton variant="plain" icon="calendar-check" to="/attendance">{{ $t("attendance.mine") }}</UiButton>
    </UiMessage>
    <UiCard v-else class="mx-auto w-full max-w-[560px] text-center">
      <UiChip tone="gold" icon="timer">{{ $t("attendance.left", { time: duration(left) }) }}</UiChip>
      <h1 class="mt-4 text-h2 font-bold [overflow-wrap:anywhere]">{{ data.title }}</h1>
      <p class="mt-1 text-body text-mut">{{ data.cohort }}</p>
      <p class="text-body text-mut">{{ weekday(data.day) }}، {{ longDate(data.day) }}</p>
      <UiButton block class="mt-7" icon="check" :loading="busy" @click="enter">{{ $t("attendance.enter") }}</UiButton>
      <p class="mt-3 text-[14px] leading-6 text-mut">{{ $t("attendance.enter_text") }}</p>
    </UiCard>
  </div>
</template>
