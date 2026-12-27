<!-- <AuthDone icon="mail-check" title="…"> text and buttons </AuthDone> → answer in the middle of a sign-in card -->
<script setup lang="ts">
defineProps<{ icon: string; title: string; tone?: "soft" | "clay" }>();
</script>

<template>
  <div class="mt-9 flex flex-col items-center text-center">
    <UiArchBadge :icon="icon" :tone="tone" />
    <h1 class="mt-4 text-h2 font-bold">{{ title }}</h1>
    <div class="mt-3 text-body text-mut"><slot /></div>
  </div>
</template>
