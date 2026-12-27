<!-- <AdminNotifyDialog v-model="open" :ids="ids" /> → writes a message to the chosen members -->
<script setup lang="ts">
const { ids } = defineProps<{ ids: string[] }>();
const emit = defineEmits<{ done: [] }>();
const open = defineModel<boolean>();
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const text = ref("");

async function send() {
  if (
    !(await run(
      () => api.post("/admin/enrollments/notify", { enrollmentIds: ids, text: text.value.trim() }),
      t("admin.members.notified"),
    ))
  )
    return;
  text.value = "";
  open.value = false;
  emit("done");
}
</script>

<template>
  <UiDialog
    v-model="open"
    :title="$t('admin.members.notify')"
    :text="$t('admin.members.notify_text', { count: num(ids.length) })"
  >
    <form @submit.prevent="send">
      <UiInput v-model="text" small :rows="4" :maxlength="500" :label="$t('admin.members.message')" />
      <div class="mt-4 grid grid-cols-2 gap-2">
        <UiButton type="submit" size="form" icon="bell" :disabled="text.trim().length < 2" :loading="busy">
          {{ $t("admin.send") }}
        </UiButton>
        <UiButton size="form" variant="plain" @click="open = false">{{ $t("admin.cancel") }}</UiButton>
      </div>
    </form>
  </UiDialog>
</template>
