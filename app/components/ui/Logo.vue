<!-- <UiLogo class="w-[66px]" /> → the written logo; white in dark mode or with `light` -->
<script setup lang="ts">
defineProps<{ light?: boolean }>();
</script>

<template>
  <span class="inline-block">
    <img v-if="light" src="/art/judi-logo-reversed.svg" :alt="$t('common.name')" class="block w-full" />
    <template v-else>
      <img src="/art/judi-logo.svg" :alt="$t('common.name')" class="block w-full dark:hidden" />
      <img src="/art/judi-logo-reversed.svg" :alt="$t('common.name')" class="hidden w-full dark:block" />
    </template>
  </span>
</template>
