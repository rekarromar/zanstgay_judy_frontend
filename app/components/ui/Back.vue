<!-- <UiBack to="/">وەرزی یەکەم</UiBack> → link to the page above -->
<script setup lang="ts">
defineProps<{ to: string }>();
</script>

<template>
  <NuxtLink
    :to="to"
    class="mb-[21px] inline-flex max-w-full items-center gap-2.5 self-start text-[15px] font-semibold leading-8 text-acc hover:underline md:mb-[26px]"
  >
    <Icon name="lucide:chevron-right" class="-ms-1.5 shrink-0 text-[20px]" />
    <span class="truncate"><slot /></span>
  </NuxtLink>
</template>
