<!-- <StudyGoals :item="item" /> → what is left to finish a subject: lessons, quizzes and the final exam -->
<script setup lang="ts">
import type { Item } from "~~/shared/types/study";

const { item } = defineProps<{ item: Item }>();
const { t } = useI18n();
const goals = computed(() => {
  const quizzes = item.sections?.flatMap((section) => section.rows).filter((row) => row.kind === "exam") ?? [];
  const list = [{ name: t("study.goal_lessons"), done: item.lessonsDone, total: item.lessonsTotal }];
  if (quizzes.length) list.push({ name: t("study.goal_quizzes"), done: doneIn(quizzes), total: quizzes.length });
  if (item.final) list.push({ name: t("study.goal_final"), done: item.final.state === "passed" ? 1 : 0, total: 1 });
  return list;
});
</script>

<template>
  <UiCard>
    <h2 class="text-h3 font-bold">{{ $t("study.goals") }}</h2>
    <ul class="mt-2">
      <li
        v-for="goal in goals"
        :key="goal.name"
        class="flex items-center gap-3.5 border-b border-line py-3.5 last:border-0 last:pb-0"
      >
        <span
          class="grid size-7 shrink-0 place-items-center rounded-full"
          :class="goal.total && goal.done >= goal.total ? 'bg-pri text-white' : 'border-2 border-field/50'"
        >
          <Icon v-if="goal.total && goal.done >= goal.total" name="lucide:check" class="text-[16px]" />
        </span>
        <span class="flex-1 text-body leading-7">{{ goal.name }}</span>
        <b class="text-body font-semibold text-acc">
          {{ $t("study.of", { done: num(goal.done), total: num(goal.total) }) }}
        </b>
      </li>
    </ul>
  </UiCard>
</template>
