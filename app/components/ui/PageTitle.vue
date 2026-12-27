<!-- <UiPageTitle title="پلانی خوێندن" text="…" /> → title and one line at the top of a page -->
<script setup lang="ts">
defineProps<{ title: string; text?: string }>();
</script>

<template>
  <div class="mb-6 md:mb-7">
    <h1 class="text-h1 font-bold">{{ title }}</h1>
    <p v-if="text" class="text-lead text-mut">{{ text }}</p>
  </div>
</template>
