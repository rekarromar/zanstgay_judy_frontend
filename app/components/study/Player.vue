<!-- <StudyPlayer :lesson="lesson" @beat="save" /> → drawn cover, then the YouTube player; reports its place every 10 seconds -->
<script setup lang="ts">
import type { Lesson } from "~~/shared/types/study";

const { lesson } = defineProps<{ lesson: Lesson }>();
const emit = defineEmits<{ beat: [position: number] }>();
const started = ref(false);
const host = ref<HTMLElement | null>(null);
const { status, ready, play, currentPosition } = useYouTubePlayer(
  host,
  computed(() => (started.value ? lesson.videoId : null)),
  {
    startAt: () => (lesson.position > lesson.durationSeconds - 10 ? 0 : lesson.position),
    onStatus: (state) => (state === "paused" || state === "ended") && emit("beat", currentPosition()),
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
        v-if="lesson.position"
        class="absolute bottom-3.5 start-3.5 rounded-xl glass-dark px-4 py-2 text-[15px] font-semibold text-white"
      >
        {{ $t("study.resume", { time: duration(lesson.position) }) }}
      </span>
    </button>
  </div>
</template>
