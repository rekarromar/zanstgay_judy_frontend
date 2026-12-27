<!-- <StudyStats :stage="stage" /> → four numbers of the learner in one stage: progress, lessons, subjects and pages -->
<script setup lang="ts">
import type { NodeView } from "~~/shared/types/study";

const { stage } = defineProps<{ stage: NodeView }>();
const { t } = useI18n();

const items = computed(() => termsOf([stage]).flatMap((term) => term.items));
const subjects = computed(() => items.value.filter((item) => item.type === "subject"));
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const outOf = (done: number, total: number) => t("study.of", { done: num(done), total: num(total) });

const stats = computed(() => [
  {
    icon: "trending-up",
    label: t("study.stat_progress", { stage: stage.name }),
    value: percent(stage.passed ? 100 : stage.progress * 100),
  },
  {
    icon: "play",
    label: t("study.stat_lessons"),
    value: outOf(sum(items.value.map((item) => item.lessonsDone)), sum(items.value.map((item) => item.lessonsTotal))),
  },
  {
    icon: "check",
    label: t("study.stat_subjects"),
    value: outOf(subjects.value.filter((item) => item.passed).length, subjects.value.length),
  },
  {
    icon: "book-open",
    label: t("study.stat_pages"),
    value: num(sum(items.value.filter((item) => item.type === "reading").map((item) => item.pagesRead))),
  },
]);
</script>

<template>
  <section class="grid grid-cols-2 gap-3 md:gap-5 xl:grid-cols-4" :aria-label="$t('study.my_progress')">
    <UiCard v-for="stat in stats" :key="stat.icon" as="div" small>
      <p class="flex items-center gap-2 text-[15px] leading-6 text-mut">
        <Icon :name="`lucide:${stat.icon}`" class="shrink-0 text-[19px] text-acc" />
        {{ stat.label }}
      </p>
      <b class="mt-2 block text-[24px] font-bold leading-9 md:text-[30px] md:leading-[44px]">{{ stat.value }}</b>
    </UiCard>
  </section>
</template>
