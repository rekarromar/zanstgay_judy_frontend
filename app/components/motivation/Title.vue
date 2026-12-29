<!-- <MotivationTitle icon="quote" title="وتەکان" text="…"> buttons </MotivationTitle> → title of one part of the page -->
<script setup lang="ts">
defineProps<{ icon: string; title: string; text: string }>();
</script>

<template>
  <header data-reveal class="flex items-end gap-4">
    <div class="min-w-0 flex-1">
      <h2 class="flex items-center gap-3 text-h2 font-bold">
        <Icon :name="`lucide:${icon}`" class="shrink-0 text-star" />
        {{ title }}
      </h2>
      <p class="mt-1 text-body opacity-75">{{ text }}</p>
    </div>
    <div v-if="$slots.default" class="flex gap-2"><slot /></div>
  </header>
</template>
