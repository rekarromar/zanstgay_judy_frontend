<script setup lang="ts">
import type { AttendanceReport } from "~~/shared/types/attendance";

definePageMeta({ layout: "app", middleware: "user-auth" });
const { t } = useI18n();
useHead({ title: () => t("attendance.mine") });
const { data, error, loading, refresh } = useLoad<AttendanceReport>("/me/attendance");
</script>

<template>
  <div class="wrap">
    <UiPageTitle :title="$t('attendance.mine')" :text="$t('attendance.mine_text')" />
    <UiLoadError v-if="error && !data" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading || !data" class="h-[360px] !rounded-[20px]" />
    <UiMessage
      v-else-if="!data.inPerson && !data.rows.length"
      small
      icon="map-pin"
      class="pt-10"
      :title="$t('attendance.only_place')"
      :text="$t('attendance.only_place_text')"
    />
    <UiCard v-else class="mx-auto max-w-[760px]"><AttendanceReport :report="data" /></UiCard>
  </div>
</template>
