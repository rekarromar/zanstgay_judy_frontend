<!-- <StudyPlayer :lesson="lesson" @beat="save" /> → drawn cover, then the YouTube player; reports its place every 10 seconds -->
<script setup lang="ts">
import type { Lesson } from "~~/shared/types/study";

const { lesson } = defineProps<{ lesson: Pick<Lesson, "videoId" | "position" | "durationSeconds"> }>();
const emit = defineEmits<{ beat: [position: number] }>();
const started = ref(false);
const host = ref<HTMLElement | null>(null);
// Sample before the iframe is destroyed, also when the phone switches apps.
function flush() {
  if (status.value === "playing" || status.value === "buffering") emit("beat", currentPosition());
}
onBeforeUnmount(flush);
useEventListener(import.meta.client ? document : null, "visibilitychange", () => {
  if (document.hidden) flush();
});
useEventListener(import.meta.client ? window : null, "pagehide", flush);
const { status, ready, failed, retry, play, currentPosition } = useYouTubePlayer(
  host,
  computed(() => (started.value ? lesson.videoId : null)),
  {
    startAt: () => (lesson.position >= lesson.durationSeconds ? 0 : lesson.position),
    onStatus: (state) => {
      if (state === "playing" || state === "paused" || state === "ended") emit("beat", currentPosition());
    },
  },
);
watch(ready, (value) => value && play());
useIntervalFn(() => status.value === "playing" && emit("beat", currentPosition()), 10_000);
</script>

<template>
  <div class="relative aspect-[740/428] overflow-hidden rounded-2xl bg-night max-md:aspect-[350/212]">
    <div v-if="started" ref="host" class="absolute inset-0 [&>iframe]:size-full" />
    <button v-else type="button" class="group absolute inset-0" :aria-label="$t('study.play')" @click="started = true">
      <UiVideoCover large class="!absolute inset-0 size-full !rounded-none" :video-id="lesson.videoId" />
      <span
        v-if="lesson.position && lesson.position < lesson.durationSeconds"
        class="absolute bottom-3.5 start-3.5 rounded-xl glass-dark px-4 py-2 text-[15px] font-semibold text-white"
      >
        {{ $t("study.resume", { time: duration(lesson.position) }) }}
      </span>
    </button>
    <div
      v-if="failed"
      class="absolute inset-0 grid place-content-center gap-3 bg-night p-4 text-center text-white"
      role="alert"
    >
      <p class="text-[15px] font-semibold">{{ $t("watching.videoFailed") }}</p>
      <UiButton size="md" variant="light" class="justify-self-center" icon="refresh-cw" @click="retry">
        {{ $t("common.retry") }}
      </UiButton>
    </div>
    <span
      v-else-if="started && !ready"
      role="status"
      class="pointer-events-none absolute inset-0 grid place-items-center text-white"
    >
      {{ $t("desk.pleaseWait") }}
    </span>
  </div>
</template>
