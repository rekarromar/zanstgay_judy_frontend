<script setup lang="ts">
definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager", group: true });
const { t } = useI18n();
useHead({ title: () => t("admin.exams.results") });
const examId = useRoute().params.id as string;
</script>

<template>
  <div class="mx-auto max-w-[640px]">
    <AdminHead :title="$t('admin.exams.results')" back="/admin/exams" :back-text="$t('admin.menu.exams')">
      <UiButton class="max-md:hidden" size="md" variant="plain" icon="settings-2" :to="`/admin/exams/${examId}`">
        {{ $t("admin.settings") }}
      </UiButton>
    </AdminHead>
    <AdminExamResults :exam-id="examId" names />
  </div>
</template>
