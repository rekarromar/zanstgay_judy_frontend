<!-- <AuthTitle title="ناونووسین" text="…" /> → title and one line above a sign-in form -->
<script setup lang="ts">
defineProps<{ title: string; text?: string }>();
</script>

<template>
  <div class="mb-[18px] mt-7 md:mt-6">
    <h1 class="text-h2 font-bold">{{ title }}</h1>
    <p v-if="text" class="mt-1 text-body text-mut">{{ text }}</p>
  </div>
</template>
