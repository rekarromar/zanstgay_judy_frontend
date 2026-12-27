<!-- <UiEmpty icon="users" text="هێشتا هیچ نییە" /> → short note inside a card that has no rows -->
<script setup lang="ts">
defineProps<{ icon: string; text: string }>();
</script>

<template>
  <div class="flex flex-col items-center gap-3 px-6 py-12 text-center text-mut">
    <Icon :name="`lucide:${icon}`" class="text-[30px]" />
    <p class="text-[15px]">{{ text }}</p>
    <slot />
  </div>
</template>
