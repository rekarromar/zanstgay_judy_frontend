<!-- <UiMessage icon="lock" title="…" text="…"> buttons </UiMessage> → message in the middle of a page -->
<script setup lang="ts">
defineProps<{
  icon: string;
  title: string;
  text?: string;
  tone?: "soft" | "clay" | "gold" | "sand" | "green";
  small?: boolean;
}>();
</script>

<template>
  <div class="mx-auto flex max-w-[760px] flex-col items-center text-center">
    <UiArchBadge :icon="icon" :tone="tone" />
    <component :is="small ? 'h2' : 'h1'" class="mt-6 font-bold text-ink" :class="small ? 'text-h2' : 'text-h1'">
      {{ title }}
    </component>
    <p v-if="text" class="mt-2 text-lead text-mut">{{ text }}</p>
    <div v-if="$slots.default" class="mt-7 flex flex-wrap items-center justify-center gap-3"><slot /></div>
  </div>
</template>
