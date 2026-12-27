<!-- <StudySteps :section="section" :lesson-id="id" /> → bar with one part for every step of the section; the open lesson is gold -->
<script setup lang="ts">
import type { SectionView } from "~~/shared/types/study";

const { section, lessonId } = defineProps<{ section: SectionView; name: string; lessonId: string }>();
const place = computed(() => section.rows.findIndex((row) => row.id === lessonId) + 1);
</script>

<template>
  <div>
    <p class="flex items-center justify-between gap-3 text-[15px] font-semibold">
      <span>{{ name }}</span>
      <span class="text-mut">{{ $t("study.step_of", { number: num(place), total: num(section.rows.length) }) }}</span>
    </p>
    <div class="mt-2 flex gap-1.5">
      <span
        v-for="row in section.rows"
        :key="row.id"
        class="h-2 flex-1 rounded-full"
        :class="row.id === lessonId ? 'bg-star' : rowState(row) === 'done' ? 'bg-pri' : 'bg-soft'"
      />
    </div>
  </div>
</template>
