<script setup lang="ts">
import type { JoinRequest } from "~~/shared/types/admin";

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
const route = useRoute();
const status = ["accepted", "rejected"].includes(String(route.query.status)) ? route.query.status : "pending";
const path = useCohortPath(`/requests?status=${status}`);
const { data, error, loading, refresh } = useLoad<{ rows: JoinRequest[] }>(path);
const request = computed(() => data.value?.rows.find((row) => row.id === route.params.id));
useHead({ title: () => request.value?.name ?? t("admin.menu.requests") });
</script>

<template>
  <div class="mx-auto max-w-[560px]">
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[480px] rounded-2xl" />
    <template v-else-if="request">
      <AdminHead
        :title="$t('admin.requests.of', { name: request.name })"
        :text="$t('admin.requests.waits', { time: since(request.createdAt) })"
        back="/admin/requests"
        :back-text="$t('admin.menu.requests')"
      />
      <AdminRequestPanel :request="request" @done="navigateTo('/admin/requests')" />
    </template>
    <UiMessage v-else small icon="mail" :title="$t('errors.request_not_found')">
      <UiButton to="/admin/requests">{{ $t("admin.menu.requests") }}</UiButton>
    </UiMessage>
  </div>
</template>
