<!-- <UiCard tone="sand">…</UiCard> → frosted card; tones: white, sand, wash -->
<script setup lang="ts">
const { as = "section", tone = "white" } = defineProps<{
  as?: string;
  tone?: "white" | "sand" | "wash";
  flush?: boolean;
  small?: boolean;
}>();
const TONES = { white: "glass-card", sand: "glass-card-sand", wash: "glass-card-wash" };
</script>

<template>
  <component
    :is="as"
    :class="[
      TONES[tone],
      small ? 'rounded-2xl' : 'rounded-2xl md:rounded-[20px]',
      !flush && (small ? 'p-5' : 'p-5 md:p-7'),
    ]"
  >
    <slot />
  </component>
</template>
