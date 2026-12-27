<!-- <MotivationVideoDialog v-model="video" /> → window that plays one video -->
<script setup lang="ts">
import type { Quote } from "~~/shared/types/study";

const video = defineModel<Quote | null>({ required: true });
</script>

<template>
  <UiDialog :model-value="!!video" wide :title="video?.title ?? ''" @update:model-value="video = null">
    <iframe
      v-if="video?.videoId"
      class="aspect-video w-full rounded-xl"
      :src="`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0&playsinline=1`"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowfullscreen
      :title="video.title"
    />
  </UiDialog>
</template>
