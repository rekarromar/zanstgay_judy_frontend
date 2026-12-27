<!-- <UiVideoPoster tone="violet" :seconds="500" shape="arch" /> → drawn cover of a video with a play button; shapes: wide, arch, small -->
<script setup lang="ts">
const { shape = "wide", tone = "video" } = defineProps<{
  shape?: "wide" | "arch" | "small";
  tone?: "video" | "short" | "violet" | "green" | "gold" | "clay";
  seconds?: number | null;
  image?: string | null;
}>();
const SIZES = {
  wide: "size-[60px] text-[25px] md:size-[84px] md:text-[35px]",
  arch: "size-[50px] text-[21px] md:size-16 md:text-[27px]",
  small: "size-9 text-[15px] md:size-[46px] md:text-[19px]",
};
const id = useId();
</script>

<template>
  <span
    class="relative block overflow-hidden"
    :class="shape === 'arch' ? '' : shape === 'small' ? 'rounded-xl' : 'rounded-2xl'"
    :style="shape === 'arch' ? { clipPath: `url(#${id})` } : undefined"
  >
    <svg v-if="shape === 'arch'" class="absolute size-0">
      <clipPath :id="id" clipPathUnits="objectBoundingBox">
        <path d="M0 1V.353C0 .148 .25 .035 .5 0C.75 .035 1 .148 1 .353V1Z" />
      </clipPath>
    </svg>
    <img v-if="image" :src="image" alt="" class="absolute inset-0 size-full object-cover" />
    <UiScene v-else :tone="tone" />
    <span
      class="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full glass-dark text-white transition group-hover:scale-105"
      :class="SIZES[shape]"
    >
      <Icon name="lucide:play" />
    </span>
    <span
      v-if="seconds && shape !== 'small'"
      class="absolute bottom-2.5 left-2.5 flex h-7 items-center rounded-lg glass-dark px-2.5 text-[14px] font-semibold leading-none text-white"
      :class="shape === 'wide' && 'md:bottom-[7px] md:left-4 md:mb-2'"
    >
      {{ duration(seconds) }}
    </span>
    <slot />
  </span>
</template>
