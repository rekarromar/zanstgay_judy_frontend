<!-- <AdminConfirm v-model="open" title="سڕینەوە" text="…" action="سڕینەوە" :busy="busy" @confirm="remove" /> → asks before something that cannot be undone -->
<script setup lang="ts">
defineProps<{ title: string; text: string; action: string; busy?: boolean }>();
defineEmits<{ confirm: [] }>();
const open = defineModel<boolean>();
</script>

<template>
  <UiDialog v-model="open" :title="title" :text="text">
    <div class="grid grid-cols-2 gap-2">
      <UiButton size="form" variant="danger" :loading="busy" @click="$emit('confirm')">{{ action }}</UiButton>
      <UiButton size="form" variant="plain" @click="open = false">{{ $t("admin.cancel") }}</UiButton>
    </div>
  </UiDialog>
</template>
