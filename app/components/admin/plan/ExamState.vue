<!-- <AdminPlanExamState :exam="quiz" /> → number of questions, and whether the exam is a draft or published -->
<script setup lang="ts">
import type { PlanExam } from "~~/shared/types/admin";

const { exam } = defineProps<{ exam: PlanExam }>();
const { t } = useI18n();
const count = computed(() => (exam.drawMode === "random" ? exam.questionCount : exam.chosen));
</script>

<template>
  <span class="flex shrink-0 items-center gap-x-3 gap-y-1 text-[13px] max-md:flex-col max-md:items-end">
    <span :class="count ? 'text-mut' : 'text-clay'">
      {{ count ? t("admin.questions_count", { count: num(count) }) : t("admin.releases.no_question") }}
    </span>
    <UiChip small :tone="exam.isPublished ? 'ok' : 'off'">
      {{ t(exam.isPublished ? "manage.published" : "admin.draft") }}
    </UiChip>
  </span>
</template>
