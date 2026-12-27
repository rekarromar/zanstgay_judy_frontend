<!-- <UiLoadError :error="error" @retry="refresh()" /> → message and a retry button when loading failed -->
<script setup lang="ts">
defineProps<{ error: unknown }>();
defineEmits<{ retry: [] }>();
const errorText = useErrorText();
</script>

<template>
  <div class="py-12 md:py-20" role="alert">
    <UiMessage icon="circle-alert" tone="clay" small :title="$t('common.load_failed')" :text="errorText(error)">
      <UiButton @click="$emit('retry')">{{ $t("common.retry") }}</UiButton>
    </UiMessage>
  </div>
</template>
