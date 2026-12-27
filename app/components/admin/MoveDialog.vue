<!-- <AdminMoveDialog v-model="open" :members="rows" @done="refresh()" /> → moves members to another group; their results stay -->
<script setup lang="ts">
const { members } = defineProps<{ members: Array<{ id: string; mode: string }> }>();
const emit = defineEmits<{ done: [] }>();
const open = defineModel<boolean>();
const { t } = useI18n();
const api = useApi();
const auth = useAdminAuthStore();
const { run, busy } = useAction();
const target = ref<string>();
const groups = computed(() =>
  auth.context.cohorts
    .filter((row) => row.id !== auth.cohortId && row.programId === auth.cohort?.programId && row.status !== "finished")
    .map((row) => ({ value: row.id, label: row.name })),
);

// One after the other; a full group stops the rest with its message.
async function move() {
  const done = await run(async () => {
    for (const { id, mode } of members)
      await api.post(`/admin/enrollments/${id}/move`, { cohortId: target.value, mode });
  }, t("admin.members.moved"));
  if (done) open.value = false;
  emit("done");
}
</script>

<template>
  <UiDialog
    v-model="open"
    :title="$t('admin.members.move')"
    :text="$t('admin.members.move_text', { count: num(members.length) })"
  >
    <form @submit.prevent="move">
      <UiSelect
        v-if="groups.length"
        v-model="target"
        small
        icon="layers"
        :label="$t('admin.group')"
        :placeholder="$t('admin.choose')"
        :options="groups"
      />
      <p v-else class="rounded-[10px] bg-goldbg px-3.5 py-3 text-[14px]">{{ $t("admin.members.no_other") }}</p>
      <div class="mt-4 grid grid-cols-2 gap-2">
        <UiButton type="submit" size="form" :disabled="!target" :loading="busy">
          {{ $t("admin.members.move_do") }}
        </UiButton>
        <UiButton size="form" variant="plain" @click="open = false">{{ $t("admin.cancel") }}</UiButton>
      </div>
    </form>
  </UiDialog>
</template>
