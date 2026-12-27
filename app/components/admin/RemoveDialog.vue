<!-- <AdminRemoveDialog v-model="open" :members="rows" @done="refresh()" /> → takes members out of their group; their results stay -->
<script setup lang="ts">
const { members } = defineProps<{ members: Array<{ id: string; name: string }> }>();
const emit = defineEmits<{ done: [] }>();
const open = defineModel<boolean>();
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const note = ref("");
const who = computed(() =>
  members.length === 1 ? members[0]!.name : t("admin.members.count", { count: num(members.length) }),
);

async function remove() {
  const body = { ids: members.map((row) => row.id), note: note.value.trim() || undefined };
  if (!(await run(() => api.post("/admin/enrollments/remove", body), t("admin.member.removed")))) return;
  note.value = "";
  open.value = false;
  emit("done");
}
</script>

<template>
  <UiDialog v-model="open" :title="$t('admin.member.remove')" :text="$t('admin.member.remove_text', { name: who })">
    <form @submit.prevent="remove">
      <UiInput v-model="note" small icon="pencil" :maxlength="500" :label="$t('admin.member.remove_reason')" />
      <div class="mt-4 grid grid-cols-2 gap-2">
        <UiButton type="submit" size="form" variant="danger" :loading="busy">{{ $t("admin.member.remove") }}</UiButton>
        <UiButton size="form" variant="plain" @click="open = false">{{ $t("admin.cancel") }}</UiButton>
      </div>
    </form>
  </UiDialog>
</template>
