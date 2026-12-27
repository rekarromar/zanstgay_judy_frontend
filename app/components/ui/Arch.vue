<!-- <UiArch :width="74" :height="92" :value="0.3" color="var(--color-fiqh)" /> → the brand arch; fills from the bottom, 0 to 1 -->
<script setup lang="ts">
const {
  width = 74,
  height = 92,
  value = 0,
  color = "var(--pri)",
  track = "var(--soft)",
} = defineProps<{ width?: number; height?: number; value?: number; color?: string; track?: string }>();
const id = useId();
const path = computed(() => {
  const w = width;
  const h = height;
  const c = Math.min(0.6 * w, h);
  return `M0 ${h}V${c}C0 ${0.42 * c} ${0.25 * w} ${0.1 * c} ${0.5 * w} 0C${0.75 * w} ${0.1 * c} ${w} ${0.42 * c} ${w} ${c}V${h}Z`;
});
const part = computed(() => Math.min(1, Math.max(0, value)) * height);
</script>

<template>
  <div
    class="relative isolate shrink-0"
    :style="{ aspectRatio: `${width} / ${height}` }"
    :class="$attrs.class ? '' : ''"
  >
    <span
      v-if="part"
      class="absolute inset-x-[8%] -bottom-[4%] -z-10 h-[28%] rounded-lg opacity-50 blur-[8px]"
      :style="{ background: color }"
    />
    <svg class="block size-full" :viewBox="`0 0 ${width} ${height}`" aria-hidden="true">
      <defs>
        <clipPath :id="`${id}c`">
          <rect x="0" :y="height - part" :width="width" :height="part" class="transition-all duration-700" />
        </clipPath>
        <linearGradient :id="`${id}g`" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="#fff" style="stop-opacity: var(--arch-shine)" />
          <stop offset=".6" stop-color="#fff" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path :d="path" :fill="track" />
      <path v-if="part" :d="path" :fill="color" :clip-path="`url(#${id}c)`" />
      <path :d="path" :fill="`url(#${id}g)`" />
    </svg>
    <div v-if="$slots.default" class="absolute inset-0 grid place-items-center"><slot /></div>
  </div>
</template>
