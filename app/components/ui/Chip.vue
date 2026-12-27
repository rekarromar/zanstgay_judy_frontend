<!-- <UiChip tone="ok">تێپەڕیوە</UiChip> → small label; tones: info, ok, gold, clay, off, dark -->
<script setup lang="ts">
const { tone = "info" } = defineProps<{
  tone?: "info" | "ok" | "gold" | "clay" | "off" | "dark";
  small?: boolean;
  icon?: string;
}>();
const TONES = {
  info: "bg-wash text-acc",
  ok: "bg-greenbg text-green",
  gold: "bg-goldbg text-gold",
  clay: "bg-claybg text-clay",
  off: "bg-sand text-mut",
  dark: "bg-deep text-white",
};
</script>

<template>
  <span
    class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold leading-none"
    :class="[TONES[tone], small ? 'h-[27px] rounded-[7px] px-2.5 text-[13px]' : 'h-8 rounded-lg px-3 text-[14px]']"
  >
    <Icon v-if="icon" :name="`lucide:${icon}`" class="text-[15px]" />
    <slot />
  </span>
</template>
