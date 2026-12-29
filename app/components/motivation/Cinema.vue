<!-- <MotivationCinema :videos="videos" @seen="mark" /> → large screen on a dark band, with the list of all videos beside it -->
<script setup lang="ts">
import type { Quote } from "~~/shared/types/study";

const { videos } = defineProps<{ videos: Quote[] }>();
const emit = defineEmits<{ seen: [video: Quote] }>();
const picked = ref("");
const playing = ref(false);
const screen = ref<HTMLElement | null>(null);
const video = computed(() => videos.find((row) => row.id === picked.value) ?? videos[0]!);

function play(row: Quote) {
  picked.value = row.id;
  playing.value = true;
  emit("seen", row);
  screen.value?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
</script>

<template>
  <section class="dark relative isolate overflow-hidden bg-[#0e1826] py-12 text-white md:py-20">
    <UiScene tone="deep" class="-z-10 !rounded-none" />
    <div class="wrap">
      <MotivationTitle icon="film" :title="$t('motivation.videos')" :text="$t('motivation.videos_text')" />
      <div class="mt-6 grid gap-5 xl:gap-7" :class="videos.length > 1 && 'xl:grid-cols-[minmax(0,1fr)_400px]'">
        <div ref="screen" class="scroll-mt-24">
          <div class="relative aspect-video overflow-hidden rounded-[22px] bg-black shadow-[0_30px_80px_-20px_#000]">
            <iframe
              v-if="playing"
              :key="video.id"
              class="absolute inset-0 size-full"
              :src="`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0&playsinline=1`"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowfullscreen
              :title="video.title"
            />
            <button
              v-else
              type="button"
              class="group absolute inset-0 text-start"
              :aria-label="`${$t('study.play')}: ${video.title}`"
              @click="play(video)"
            >
              <UiVideoCover
                large
                :video-id="video.videoId"
                class="!absolute inset-0 size-full !rounded-none transition duration-700 group-hover:scale-[1.03]"
              />
            </button>
          </div>
          <h3 class="mt-4 text-h3 font-bold">{{ video.title }}</h3>
          <p v-if="video.durationSeconds" class="text-[15px] text-on-deep">
            {{ $t("study.minutes", { minutes: duration(video.durationSeconds) }) }}
          </p>
        </div>
        <div v-if="videos.length > 1" class="relative">
          <ul
            class="max-h-[430px] space-y-2 overflow-y-auto rounded-[22px] glass-dark p-2.5 [scrollbar-color:#6c86a3_transparent] [scrollbar-width:thin] xl:absolute xl:inset-x-0 xl:top-0 xl:max-h-full"
          >
            <li v-for="row in videos" :key="row.id">
              <button
                type="button"
                class="group flex w-full items-center gap-3.5 rounded-2xl p-2 text-start transition hover:bg-white/10"
                :class="row.id === video.id && 'bg-white/15'"
                :aria-current="row.id === video.id || undefined"
                @click="play(row)"
              >
                <UiVideoCover :video-id="row.videoId" class="w-[124px] md:w-[136px]" />
                <span class="min-w-0">
                  <b class="line-clamp-2 text-[15px] font-semibold leading-[25px]">{{ row.title }}</b>
                  <span class="text-[13px] text-on-deep">{{ duration(row.durationSeconds) }}</span>
                </span>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>
