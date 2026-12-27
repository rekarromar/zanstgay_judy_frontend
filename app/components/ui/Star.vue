<!-- <UiStar :size="14" color="var(--color-fiqh)" /> → eight-pointed star; `halo` adds the gold light -->
<script setup lang="ts">
const { size = 14, color = "var(--color-star)" } = defineProps<{ size?: number; color?: string; halo?: boolean }>();
const id = useId();
// 16 points around a circle; the inner ones sit at 78% of the outer.
const POINTS = Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 39 : 50;
  const angle = (i * Math.PI) / 8;
  return `${(50 + r * Math.sin(angle)).toFixed(1)},${(50 - r * Math.cos(angle)).toFixed(1)}`;
}).join(" ");
</script>

<template>
  <svg class="shrink-0 overflow-visible" :width="size" :height="size" viewBox="0 0 100 100" aria-hidden="true">
    <template v-if="halo">
      <radialGradient :id="id">
        <stop stop-color="#F2B95C" stop-opacity=".6" />
        <stop offset="1" stop-color="#F2B95C" stop-opacity="0" />
      </radialGradient>
      <circle cx="50" cy="50" r="115" :fill="`url(#${id})`" />
    </template>
    <polygon :points="POINTS" :fill="color" />
  </svg>
</template>
