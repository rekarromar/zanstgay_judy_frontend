<!-- <UiArchBadge icon="award" /> → arch with an icon, at the top of message pages; tones: soft, clay, gold, pri -->
<script setup lang="ts">
const { tone = "soft" } = defineProps<{ icon: string; tone?: "soft" | "clay" | "gold" | "sand" | "green" }>();
const TRACKS = {
  soft: "var(--soft)",
  clay: "var(--claybg)",
  gold: "var(--goldbg)",
  sand: "var(--sand)",
  green: "var(--greenbg)",
};
const TEXT = { soft: "text-acc", clay: "text-clay", gold: "text-gold", sand: "text-mut", green: "text-green" };
</script>

<template>
  <UiArch :width="108" :height="134" :track="TRACKS[tone]" class="w-[108px]" :class="TEXT[tone]">
    <Icon :name="`lucide:${icon}`" class="mt-3 text-[40px]" />
  </UiArch>
</template>
