<script setup lang="ts">
import type { Question } from "~~/shared/types/admin";

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.questions.edit") });
const { data, error, refresh } = useLoad<Question>(`/admin/questions/${useRoute().params.id}`);
const back = computed(() => (data.value ? `/admin/questions?bank=${bankKey(data.value)}` : "/admin/questions"));
</script>

<template>
  <div class="mx-auto max-w-[560px]">
    <AdminHead
      :title="$t('admin.questions.edit')"
      :text="
        data
          ? data.exams
            ? $t('admin.questions.exams', { count: num(data.exams) })
            : $t('admin.questions.unused')
          : ''
      "
      :back="back"
      :back-text="$t('admin.menu.questions')"
    />
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="!data" class="h-[560px] rounded-2xl" />
    <AdminCard v-else><AdminQuestionForm :question="data" @done="navigateTo(back)" /></AdminCard>
  </div>
</template>
