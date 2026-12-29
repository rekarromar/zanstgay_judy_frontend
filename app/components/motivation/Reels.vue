<!-- <MotivationReels :reels="reels" :base="base" /> → row of tall videos to slide through; a gold line means not seen yet -->
<script setup lang="ts">
import type { Quote } from "~~/shared/types/study";

defineProps<{ reels: Quote[]; base: string }>();
const rail = ref<HTMLElement | null>(null);
// The page runs from right to left, so forward is to the left.
const slide = (step: number) =>
  rail.value?.scrollBy({ left: -step * rail.value.clientWidth * 0.8, behavior: "smooth" });
</script>

<template>
  <section>
    <MotivationTitle icon="clapperboard" :title="$t('motivation.shorts')" :text="$t('motivation.shorts_text')">
      <button type="button" class="rail-button" :aria-label="$t('motivation.back')" @click="slide(-1)">
        <Icon name="lucide:chevron-right" />
      </button>
      <button type="button" class="rail-button" :aria-label="$t('motivation.forward')" @click="slide(1)">
        <Icon name="lucide:chevron-left" />
      </button>
    </MotivationTitle>
    <ol
      ref="rail"
      data-reveal
      class="-mx-4 mt-2 flex snap-x scroll-px-4 gap-3.5 overflow-x-auto px-4 py-3 [scrollbar-width:none] md:gap-5"
    >
      <li v-for="reel in reels" :key="reel.id" class="w-[164px] shrink-0 snap-start md:w-[226px]">
        <NuxtLink
          :to="`${base}/shorts/${reel.id}`"
          class="group relative block overflow-hidden rounded-[20px] shadow-lg outline-2 outline-offset-2 transition duration-300 hover:-translate-y-1.5 hover:shadow-2xl"
          :class="reel.seen ? 'outline-transparent' : 'outline-star'"
        >
          <UiVideoCover reel :video-id="reel.videoId" class="w-full !rounded-none" />
          <span class="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-black/25" />
          <span v-if="reel.durationSeconds" class="absolute start-3 top-3 text-[13px] font-semibold text-white">
            {{ duration(reel.durationSeconds) }}
          </span>
          <b
            class="absolute inset-x-3.5 bottom-3.5 line-clamp-3 text-[15px] font-semibold leading-[25px] text-white md:text-[17px] md:leading-7"
          >
            {{ reel.title }}
          </b>
        </NuxtLink>
      </li>
    </ol>
  </section>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.rail-button {
  @apply hidden size-11 place-items-center rounded-full glass-card text-[20px] text-acc transition hover:scale-105 md:grid;
}
</style>
