<!-- Read-only preview. No student identity, progress writes or enrollment required. -->
<script setup lang="ts">
import type { PreviewSection } from "~~/shared/types/admin";

const { sections } = defineProps<{
  subject: {
    title: string;
    field: string | null;
    icon?: string | null;
    teacher?: string | null;
    book?: string | null;
    description?: string | null;
  };
  sections: PreviewSection[];
}>();
const picked = ref("");
const rows = computed(() => sections.flatMap((section) => section.rows));
const blocked = (row: PreviewSection["rows"][number]) =>
  row.status === "hidden" || (!!row.previewState && row.previewState !== "open");
const available = (row: PreviewSection["rows"][number]) =>
  !blocked(row) && row.type === "lesson" && row.status !== "live" && recorded(row.videoId, row.durationSeconds);
const video = computed(
  () => rows.value.find((row) => row.id === picked.value && available(row)) ?? rows.value.find(available),
);
const player = ref<HTMLElement>();
function watchRow(id: string) {
  picked.value = id;
  player.value?.scrollIntoView({ block: "nearest" });
}
</script>
<template>
  <section class="min-w-0 space-y-4">
    <div class="flex items-center gap-3">
      <UiSubjectIcon :subject="subject" size="large" />
      <div class="min-w-0">
        <h3 class="text-[20px] font-bold leading-8 [overflow-wrap:anywhere]">{{ subject.title }}</h3>
        <p v-if="subject.teacher || subject.book" class="text-[14px] text-mut">
          {{ [subject.teacher, subject.book].filter(Boolean).join(" · ") }}
        </p>
      </div>
    </div>
    <p v-if="subject.description" class="text-[15px]">{{ subject.description }}</p>
    <p class="rounded-xl bg-wash px-3 py-2 text-[14px] text-acc">{{ $t("guide.previewNote") }}</p>
    <div v-if="video" ref="player">
      <StudyPlayer
        :key="video.id"
        :lesson="{ videoId: video.videoId ?? null, durationSeconds: video.durationSeconds ?? 0, position: 0 }"
      />
      <p class="mt-1 font-semibold">{{ video.title }}</p>
    </div>
    <UiEmpty v-if="!rows.length" icon="video" :text="$t('guide.previewEmpty')" />
    <div v-for="(section, i) in sections" :key="i" class="overflow-hidden rounded-xl border border-line">
      <h4 class="bg-sand px-4 py-2 text-[15px] font-semibold">{{ section.title }}</h4>
      <button
        v-for="row in section.rows"
        :key="row.id"
        type="button"
        class="flex min-h-12 w-full items-center gap-3 border-t border-line px-4 py-2 text-start text-[14px] enabled:hover:bg-wash disabled:!cursor-default"
        :class="row === video && 'bg-wash text-acc'"
        :disabled="!available(row)"
        :aria-current="row === video ? 'true' : undefined"
        @click="watchRow(row.id)"
      >
        <Icon
          class="shrink-0 text-[18px]"
          :name="
            blocked(row)
              ? 'lucide:lock'
              : row.type === 'exam'
                ? 'lucide:clipboard-check'
                : row.status === 'live'
                  ? 'lucide:video'
                  : available(row)
                    ? 'lucide:circle-play'
                    : 'lucide:clock'
          "
        />
        <span class="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]">{{ row.title }}</span>
        <span class="text-[13px] text-mut">
          {{
            blocked(row)
              ? $t(
                  row.previewState === "locked"
                    ? "state.locked"
                    : row.previewState === "closed"
                      ? "state.closed"
                      : "state.not_opened",
                )
              : row.status === "live" && row.liveStartsAt
                ? dayName(row.liveStartsAt) + " · " + clockLong(row.liveStartsAt)
                : row.type === "exam"
                  ? $t("study.quiz")
                  : available(row)
                    ? duration(row.durationSeconds)
                    : $t("guide.preparing")
          }}
        </span>
      </button>
    </div>
  </section>
</template>
