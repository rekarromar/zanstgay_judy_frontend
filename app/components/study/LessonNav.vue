<!-- Keep the next useful action within reach of the player. -->
<script setup lang="ts">
import type { Item, ExamView } from "~~/shared/types/study";
const { item, base, lessonId } = defineProps<{ item: Item; base: string; lessonId: string; completed?: boolean }>();
const { t } = useI18n();
const rows = computed(() => item.sections?.flatMap((section) => section.rows) ?? []);
const index = computed(() => rows.value.findIndex((row) => row.id === lessonId));
const before = computed(() =>
  rows.value.slice(0, Math.max(index.value, 0)).findLast((row) => row.kind === "lesson" && row.state === "open"),
);
const after = computed(() => {
  const remaining = rows.value.slice(index.value + 1);
  // Optional or already passed quizzes must not obscure a playable lesson.
  return (
    remaining.find(
      (row) =>
        row.kind === "lesson" ||
        (row.state !== "passed" && (row.required || row.state === "open" || row.state === "running")),
    ) ?? item.final
  );
});
const link = computed(() => after.value && rowLink(base, item.id, after.value));
function examHelp(exam: ExamView) {
  if (exam.reason === "lessons_required") return t("watching.needLessons");
  if (exam.reason === "exam_not_open" && exam.opensAt)
    return t("watching.examWhen", { day: monthDate(exam.opensAt), time: clockLong(exam.opensAt) });
  return t("watching.waitingExam");
}
const action = computed(() => {
  const row = after.value;
  if (!row) return t("study.back_subject");
  if (row.kind === "lesson")
    return t(row.state !== "open" ? "watching.why" : row.isLive ? "watching.liveDetails" : "study.next");
  if (row.attemptId) return t(row.state === "running" ? "watching.resumeQuiz" : "watching.result");
  return t(row.id === item.final?.id ? "watching.openExam" : "study.go_quiz");
});
</script>

<template>
  <nav :aria-label="t('study.next_step')" class="space-y-3 rounded-2xl glass-card p-4 md:p-5">
    <div v-if="after" class="space-y-1">
      <p class="text-[14px] text-mut">
        {{
          t(
            after.kind === "lesson"
              ? "watching.after"
              : after.id === item.final?.id
                ? "watching.nextExam"
                : "watching.nextQuiz",
          )
        }}
      </p>
      <h2 class="text-h4 font-bold [overflow-wrap:anywhere]">{{ after.title }}</h2>
      <p v-if="after.kind === 'exam' && !link" class="text-[15px] text-mut">{{ examHelp(after) }}</p>
      <p v-if="after.kind === 'lesson' && after.state !== 'open'" class="text-[15px] text-mut">
        {{ t(`state.${after.state}`) }}
      </p>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <UiButton v-if="before" variant="plain" size="md" icon="chevron-right" :to="rowLink(base, item.id, before)">
        {{ t("study.previous") }}
      </UiButton>
      <UiButton
        v-if="link"
        class="ms-auto"
        size="md"
        icon-end="chevron-left"
        :variant="completed ? 'main' : 'wash'"
        :to="link"
      >
        {{ action }}
      </UiButton>
      <UiButton v-else class="ms-auto" size="md" variant="plain" :to="`${base}/items/${item.id}`">
        {{ t("study.back_subject") }}
      </UiButton>
    </div>
  </nav>
</template>
