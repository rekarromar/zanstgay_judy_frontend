<!-- <StudyStep :number="1" :done="completed">…</StudyStep> → one step of a lesson, with its number and a line to the next step -->
<script setup lang="ts">
defineProps<{ number: number; done?: boolean; last?: boolean }>();
</script>

<template>
  <li class="relative flex gap-3 pb-6 last:pb-0 md:gap-5">
    <span
      v-if="!last"
      class="absolute start-[19px] top-6 h-full w-0.5 max-md:hidden"
      :class="done ? 'bg-pri' : 'bg-line'"
    />
    <StudyMark class="mt-5 max-md:hidden" :state="done ? 'done' : 'open'" :number="number" />
    <div class="min-w-0 flex-1"><slot /></div>
  </li>
</template>
