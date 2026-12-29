<!-- The recording and the chosen audience have independent states. -->
<script setup lang="ts">
import type { ReleaseRow } from "~/composables/useReleaseTree";
const { row, ready, draft } = defineProps<{ row?: ReleaseRow; ready: boolean; draft?: boolean }>();
const { t } = useI18n();
const now = useNow({ interval: 30_000 });
const label = computed(() => {
  if (draft) return { tone: "off" as const, text: t("admin.draft") };
  if (row?.status === "live" && row.liveStartsAt) {
    const start = Date.parse(row.liveStartsAt);
    const end = row.liveEndsAt ? Date.parse(row.liveEndsAt) : start + 3_600_000;
    return {
      tone: "gold" as const,
      text:
        now.value.getTime() < start
          ? t("access.scheduled", { time: monthDate(row.liveStartsAt) + " · " + clockLong(row.liveStartsAt) })
          : now.value.getTime() < end
            ? t("access.liveNow")
            : t("access.ended"),
    };
  }
  if (!ready) return { tone: "clay" as const, text: t("hub.missing") };
  if (row?.status === "open") return { tone: "ok" as const, text: t("admin.releases.open") };
  return { tone: "info" as const, text: t("hub.ready") };
});
</script>
<template>
  <UiChip small :tone="label.tone" class="!h-auto min-h-[27px] max-w-full !whitespace-normal py-1 !leading-5">
    {{ label.text }}
  </UiChip>
</template>
