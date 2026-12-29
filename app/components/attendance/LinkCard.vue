<!-- <AttendanceLinkCard :form="form" @changed="refresh()" /> → link of a form with its code to scan, the time left, and a new link -->
<script setup lang="ts">
import { renderSVG } from "uqr";
import type { AttendanceDetail } from "~~/shared/types/attendance";

const { form } = defineProps<{ form: AttendanceDetail }>();
const emit = defineEmits<{ changed: [] }>();
const { t } = useI18n();
const api = useApi();
const toast = useToast();
const { run, busy } = useAction();
const minutes = ref(LINK_DEFAULT);
const big = ref(false);
const left = useCountdown(() => form.secondsLeft);
const link = computed(() => `${location.origin}/attendance/${form.token}`);
const code = computed(
  () => `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(link.value, { border: 2, ecc: "M" }))}`,
);
const choices = useLinkTimes();
// Show the closed state when the time ends.
watch(left, (value) => !value && emit("changed"));

async function renew(value: number) {
  const text = t(value ? "attendance.renewed" : "attendance.closed_done");
  if (await run(() => api.post(`/admin/attendance/${form.id}/link`, { minutes: value }), text)) emit("changed");
}

const copy = () =>
  navigator.clipboard.writeText(link.value).then(
    () => toast.ok(t("common.copied")),
    () => toast.fail(t("errors.unknown")),
  );
</script>

<template>
  <AdminCard :title="$t('attendance.link')">
    <template #side>
      <UiChip small :tone="left ? 'ok' : 'off'" :icon="left ? 'timer' : 'lock'">
        {{ left ? $t("attendance.left", { time: duration(left) }) : $t("attendance.expired") }}
      </UiChip>
    </template>
    <template v-if="left">
      <button
        type="button"
        class="mx-auto mt-4 block rounded-2xl bg-white p-2 ring-1 ring-line"
        :aria-label="$t('attendance.big')"
        @click="big = true"
      >
        <img :src="code" alt="" class="size-[190px]" />
      </button>
      <p class="mt-3 truncate rounded-[10px] bg-sand px-3 py-2 text-center text-[13px]" dir="ltr">
        {{ link.replace(/^https?:\/\//, "") }}
      </p>
      <div class="mt-3 grid grid-cols-2 gap-2">
        <UiButton size="md" icon="copy" @click="copy">{{ $t("attendance.copy") }}</UiButton>
        <UiButton size="md" variant="plain" icon="maximize" @click="big = true">{{ $t("attendance.big") }}</UiButton>
      </div>
    </template>
    <p v-else class="mt-2 text-[14px] leading-6 text-mut">{{ $t("attendance.expired_text") }}</p>

    <div class="mt-5 border-t border-line pt-4">
      <UiSelect v-model="minutes" small icon="timer" :label="$t('attendance.lasts')" :options="choices" />
      <UiButton
        size="form"
        block
        class="mt-3"
        icon="refresh-cw"
        :variant="left ? 'plain' : 'main'"
        :loading="busy"
        @click="renew(+minutes)"
      >
        {{ $t("attendance.renew") }}
      </UiButton>
      <p class="mt-2 text-[13px] leading-5 text-mut">{{ $t("attendance.renew_text") }}</p>
      <UiButton v-if="left" size="md" variant="danger" block class="mt-3" icon="lock" @click="renew(0)">
        {{ $t("attendance.close") }}
      </UiButton>
    </div>

    <UiDialog v-model="big" :title="form.title" :text="$t('attendance.scan')">
      <img :src="code" alt="" class="mx-auto w-full max-w-[420px] rounded-2xl bg-white p-2" />
      <p class="mt-4 text-center text-[20px] font-bold">
        {{ left ? $t("attendance.left", { time: duration(left) }) : $t("attendance.expired") }}
      </p>
    </UiDialog>
  </AdminCard>
</template>
