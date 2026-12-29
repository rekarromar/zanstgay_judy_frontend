<!-- <AdminPlanQuizzes :sections="rows" :item-id="item.id" @add="addQuiz" /> → quizzes of a subject, grouped by section -->
<script setup lang="ts">
import type { PlanExam, PlanSection } from "~~/shared/types/admin";

const { sections } = defineProps<{ sections: PlanSection[]; itemId: string; subjectId: string; busy?: boolean }>();
const emit = defineEmits<{ add: [section: PlanSection]; lessons: [] }>();
const { t } = useI18n();

// A quiz can follow one lesson or the whole section.
function placeOf(quiz: PlanExam, section: PlanSection) {
  const lesson = section.lessons.find((row) => row.id === quiz.lessonId);
  return lesson ? t("hub.afterLesson", { name: lesson.title }) : t("hub.afterSection");
}
</script>

<template>
  <UiEmpty v-if="!sections.length" icon="clipboard-check" :text="t('hub.quizNeedsLesson')">
    <UiButton size="md" @click="emit('lessons')">{{ t("hub.goLessons") }}</UiButton>
  </UiEmpty>
  <div v-else class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-[14px] text-mut">{{ t("hub.quizHelp") }}</p>
      <UiButton size="sm" variant="plain" icon="list-checks" :to="`/admin/questions?bank=subjectId:${subjectId}`">
        {{ t("admin.menu.questions") }}
      </UiButton>
    </div>
    <AdminCard v-for="section in sections" :key="section.id" flush :title="section.title">
      <template #side>
        <UiButton size="sm" variant="plain" icon="plus" :disabled="busy" @click="emit('add', section)">
          {{ t("hub.newQuiz") }}
        </UiButton>
      </template>
      <NuxtLink
        v-for="quiz in section.quizzes"
        :key="quiz.id"
        :to="`/admin/exams/${quiz.id}?item=${itemId}`"
        class="flex min-h-[60px] items-center gap-3 border-t border-line px-4 py-2.5 hover:bg-wash/50 md:px-[25px]"
      >
        <Icon name="lucide:clipboard-check" class="shrink-0 text-[20px] text-acc" />
        <span class="min-w-0 flex-1">
          <b class="block text-[15px] font-semibold [overflow-wrap:anywhere]">{{ quiz.title }}</b>
          <span class="block text-[13px] text-mut">{{ placeOf(quiz, section) }}</span>
        </span>
        <AdminPlanExamState :exam="quiz" />
        <Icon name="lucide:pencil" class="shrink-0 text-[18px] text-acc" />
      </NuxtLink>
      <p v-if="!section.quizzes.length" class="border-t border-line px-4 py-4 text-[14px] text-mut md:px-[25px]">
        {{ t("hub.noQuiz") }}
      </p>
    </AdminCard>
  </div>
</template>
