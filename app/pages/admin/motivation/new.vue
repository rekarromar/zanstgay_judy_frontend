<script setup lang="ts">
definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.motivation.new_quote") });
const auth = useAdminAuthStore();
const day = String(useRoute().query.day ?? "");
</script>

<template>
  <div class="mx-auto max-w-[560px]">
    <AdminHead
      :title="$t('admin.motivation.new_quote')"
      :text="$t('admin.motivation.one_a_day')"
      back="/admin/motivation"
      :back-text="$t('admin.menu.motivation')"
    />
    <AdminCard v-if="auth.program">
      <AdminQuoteForm :program-id="auth.program.id" :day="day" @done="navigateTo('/admin/motivation')" />
    </AdminCard>
  </div>
</template>
