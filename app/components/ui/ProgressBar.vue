<!-- <UiProgressBar :value="42" color="var(--color-fiqh)" /> → bar that fills from the right, 0 to 100 -->
<script setup lang="ts">
const { color = "var(--pri)" } = defineProps<{ value: number; color?: string; thin?: boolean; label?: string }>();
</script>

<template>
  <div
    class="relative rounded-full bg-soft"
    :class="thin ? 'h-1.5' : 'h-2'"
    role="progressbar"
    :aria-valuenow="Math.round(value)"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="label"
  >
    <div
      class="absolute inset-y-0 start-0 rounded-full transition-[width] duration-500"
      :style="{
        width: `${Math.min(100, Math.max(0, value))}%`,
        background: `linear-gradient(to left, ${color}, color-mix(in srgb, ${color} 68%, white))`,
        boxShadow: value > 0 ? `0 4px 10px -1px color-mix(in srgb, ${color} 55%, transparent)` : undefined,
      }"
    />
  </div>
</template>
