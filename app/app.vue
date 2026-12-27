<script setup lang="ts">
const { dark } = useTheme();
useHead({
  htmlAttrs: { class: computed(() => (dark.value ? "dark" : "")) },
  meta: [{ name: "theme-color", content: computed(() => (dark.value ? "#141B25" : "#F8F7F4")) }],
  titleTemplate: (title) => (title && title !== "زانستگەی جودی" ? `${title} · زانستگەی جودی` : "زانستگەی جودی"),
});
</script>

<template>
  <NuxtLoadingIndicator color="#C89651" />
  <NuxtLayout><NuxtPage /></NuxtLayout>
  <UiToasts />
</template>
