<!-- <AdminPlanFinal :exam="data.final" :item-id="item.id" @add="…" @remove="…" /> → the last exam of a subject -->
<script setup lang="ts">
import type { PlanExam } from "~~/shared/types/admin";

const { exam } = defineProps<{ exam: PlanExam | null; itemId: string; subjectId: string; busy?: boolean }>();
const emit = defineEmits<{ add: []; remove: [] }>();
const { t } = useI18n();
const facts = computed(() =>
  exam
    ? [
        { label: t("admin.exams.time"), value: num(exam.durationMinutes) },
        { label: t("admin.exams.pass"), value: percent(exam.passPercent) },
        { label: t("admin.exams.attempts"), value: num(exam.maxAttempts) },
      ]
    : [],
);
</script>

<template>
  <UiEmpty v-if="!exam" icon="award" :text="t('hub.noFinal')">
    <UiButton size="md" icon="plus" :loading="busy" @click="emit('add')">{{ t("admin.plan.add_final") }}</UiButton>
    <p class="text-[14px]">{{ t("hub.finalHelp") }}</p>
  </UiEmpty>
  <AdminCard v-else :title="exam.title" :text="t('hub.finalText')">
    <template #side><AdminPlanExamState :exam="exam" /></template>
    <dl class="mt-4 grid gap-3 sm:grid-cols-3">
      <div v-for="fact in facts" :key="fact.label" class="rounded-xl bg-wash p-3.5">
        <dt class="text-[13px] text-mut">{{ fact.label }}</dt>
        <dd class="text-[18px] font-bold">{{ fact.value }}</dd>
      </div>
    </dl>
    <div class="mt-4 flex flex-wrap gap-2">
      <UiButton size="md" icon="pencil" :to="`/admin/exams/${exam.id}?item=${itemId}`">
        {{ t("hub.editFinal") }}
      </UiButton>
      <UiButton size="md" variant="plain" icon="list-checks" :to="`/admin/questions?bank=subjectId:${subjectId}`">
        {{ t("admin.menu.questions") }}
      </UiButton>
      <UiButton size="md" variant="danger" class="md:ms-auto" :disabled="busy" @click="emit('remove')">
        {{ t("admin.plan.remove_final") }}
      </UiButton>
    </div>
  </AdminCard>
</template>
