<!-- <StudyLessonNav :item="item" :base="base" :lesson-id="id" :completed="lesson.completed" /> → buttons to the lesson before and the next lesson or quiz -->
<script setup lang="ts">
import type { Item } from "~~/shared/types/study";

const { item, base, lessonId } = defineProps<{ item: Item; base: string; lessonId: string; completed?: boolean }>();
const rows = computed(() => item.sections?.flatMap((section) => section.rows) ?? []);
const index = computed(() => rows.value.findIndex((row) => row.id === lessonId));
const before = computed(() => rows.value.slice(0, Math.max(0, index.value)).findLast((row) => row.kind === "lesson"));
// After the last lesson comes the final exam of the subject.
const after = computed(() => rows.value[index.value + 1] ?? item.final ?? undefined);
const afterClosed = computed(() => !!after.value && isClosed(rowState(after.value)));
</script>

<template>
  <nav class="flex items-stretch gap-3">
    <UiButton v-if="before" variant="plain" icon="chevron-right" :to="rowLink(base, item.id, before)">
      {{ $t("study.previous") }}
    </UiButton>
    <span
      v-if="after && afterClosed"
      class="ms-auto flex items-center gap-2 rounded-xl bg-sand px-4 text-[15px] font-semibold text-mut"
    >
      <Icon name="lucide:lock" class="text-[18px]" />
      {{ $t(completed ? `state.${after.state}` : "study.finish_first") }}
    </span>
    <UiButton
      v-else-if="after"
      class="ms-auto"
      icon-end="chevron-left"
      :variant="completed ? undefined : 'plain'"
      :to="rowLink(base, item.id, after)"
    >
      {{ $t(after.kind === "exam" ? "study.go_quiz" : "study.next") }}
    </UiButton>
    <UiButton v-else class="ms-auto" variant="plain" :to="`${base}/items/${item.id}`">
      {{ $t("study.back_subject") }}
    </UiButton>
  </nav>
</template>
