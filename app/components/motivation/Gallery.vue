<!-- <MotivationGallery :reels="reels" :videos="videos" :quotes="quotes" :base="base" @seen="mark" @share="shareQuote" /> → reels, videos and quotes, which rise while scrolling -->
<script setup lang="ts">
import type { Quote } from "~~/shared/types/study";

defineProps<{ reels: Quote[]; videos: Quote[]; quotes: Quote[]; base: string }>();
const emit = defineEmits<{ seen: [item: Quote]; share: [quote: Quote] }>();
useReveal("[data-reveal]");
</script>

<template>
  <div class="space-y-12 md:space-y-20">
    <MotivationReels v-if="reels.length" id="reels" class="wrap scroll-mt-24" :reels="reels" :base="base" />
    <MotivationCinema
      v-if="videos.length"
      id="videos"
      class="scroll-mt-16"
      :videos="videos"
      @seen="emit('seen', $event)"
    />
    <MotivationWall
      v-if="quotes.length"
      id="quotes"
      class="wrap scroll-mt-24"
      :quotes="quotes"
      @share="emit('share', $event)"
    />
  </div>
</template>
