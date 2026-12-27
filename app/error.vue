<script setup lang="ts">
import type { NuxtError } from "#app";

const { error } = defineProps<{ error: NuxtError }>();
const missing = computed(() => error.statusCode === 404);
const { dark } = useTheme();
const { t } = useI18n();
useHead({
  htmlAttrs: { class: computed(() => (dark.value ? "dark" : "")) },
  title: () => t(missing.value ? "error.missing" : "error.broken"),
});
</script>

<template>
  <NuxtLayout name="default">
    <div class="flex flex-1 flex-col items-center justify-center px-6 pb-24 pt-6 text-center">
      <template v-if="missing">
        <UiArch :width="200" :height="250" class="w-[150px] md:w-[200px]">
          <div class="flex flex-col items-center gap-3 pt-6">
            <b class="text-[44px] font-semibold leading-none text-acc md:text-[58px]">٤٠٤</b>
            <UiStar :size="20" halo />
          </div>
        </UiArch>
        <h1 class="mt-6 text-h1 font-bold">{{ $t("error.missing") }}</h1>
        <p class="mt-3 text-lead text-mut">{{ $t("error.missing_text") }}</p>
        <UiButton class="mt-4" @click="clearError({ redirect: '/' })">{{ $t("join.home") }}</UiButton>
      </template>
      <UiMessage v-else icon="circle-alert" tone="clay" :title="$t('error.broken')" :text="$t('error.broken_text')">
        <UiButton @click="clearError({ redirect: $route.fullPath })">{{ $t("common.retry") }}</UiButton>
      </UiMessage>
    </div>
  </NuxtLayout>
  <UiToasts />
</template>
