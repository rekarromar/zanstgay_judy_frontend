<!-- <UiExpand :open="open"> … </UiExpand> → content that opens and closes smoothly -->
<script setup lang="ts">
defineProps<{ open: boolean }>();
</script>

<template>
  <Transition
    enter-active-class="transition-[grid-template-rows,opacity] duration-300 ease-out *:overflow-hidden"
    leave-active-class="transition-[grid-template-rows,opacity] duration-200 ease-in *:overflow-hidden"
    enter-from-class="!grid-rows-[0fr] opacity-0"
    leave-to-class="!grid-rows-[0fr] opacity-0"
  >
    <div v-if="open" class="grid grid-cols-[minmax(0,1fr)] grid-rows-[1fr]">
      <div><slot /></div>
    </div>
  </Transition>
</template>
