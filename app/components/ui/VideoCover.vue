<!-- <UiVideoCover :video-id="lesson.videoId" icon="play" /> → picture of a YouTube video, or a drawn one when there is none; `large` is for wide places, `sharp` for cards, `reel` for tall videos, `plain` has no play button -->
<script setup lang="ts">
const {
  videoId,
  icon = "play",
  large,
  sharp,
  reel,
} = defineProps<{
  videoId?: string | null;
  icon?: string;
  dim?: boolean;
  large?: boolean;
  sharp?: boolean;
  reel?: boolean;
  plain?: boolean;
}>();
// Not every video has the biggest picture, so a smaller one follows.
const names = computed(() => {
  if (reel) return ["oar2", "hqdefault"];
  if (large) return ["maxresdefault", "hqdefault"];
  return [sharp ? "hqdefault" : "mqdefault"];
});
const tried = ref(0);
const image = ref<HTMLImageElement | null>(null);
watch(
  () => [videoId, reel],
  () => (tried.value = 0),
);
const src = computed(() => {
  const name = names.value[tried.value];
  return videoId && name ? `https://i.ytimg.com/vi/${videoId}/${name}.jpg` : "";
});

// YouTube answers with a small grey picture when it has none.
function check() {
  const img = image.value;
  if (img?.complete && img.naturalWidth <= 120) tried.value++;
}
onMounted(check);
</script>

<template>
  <span
    class="relative block shrink-0 overflow-hidden rounded-[10px] bg-sand"
    :class="reel ? 'aspect-[9/16]' : 'aspect-video'"
  >
    <img
      v-if="src"
      ref="image"
      :key="src"
      :src="src"
      alt=""
      :loading="large ? 'eager' : 'lazy'"
      referrerpolicy="no-referrer"
      class="absolute inset-0 size-full object-cover"
      @load="check"
      @error="tried++"
    />
    <UiScene v-else-if="!dim" />
    <span
      v-if="!plain"
      class="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full transition group-hover:scale-110"
      :class="[
        large ? 'size-16 md:size-20' : reel || sharp ? 'size-12' : 'size-8',
        dim ? 'text-mut' : 'glass-dark text-white',
      ]"
    >
      <Icon
        :name="`lucide:${icon}`"
        :class="large ? 'text-[28px] md:text-[34px]' : reel || sharp ? 'text-[21px]' : 'text-[16px]'"
      />
    </span>
  </span>
</template>
