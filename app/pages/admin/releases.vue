<script setup lang="ts">
definePageMeta({ layout: "admin", middleware: "admin-auth", group: true });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.releases") });
</script>
<template>
  <AdminAvailability />
</template>
