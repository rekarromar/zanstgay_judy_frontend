<!-- <AttendanceFormDialog v-model="open" :form="form" @saved="refresh()" /> → add a form, or change the name and day of one -->
<script setup lang="ts">
const { form = null } = defineProps<{ form?: { id: string; title: string; day: string } | null }>();
const emit = defineEmits<{ saved: [id: string] }>();
const open = defineModel<boolean>();
const { t } = useI18n();
const api = useApi();
const auth = useAdminAuthStore();
const { run, busy } = useAction();
const fields = reactive({ title: "", day: "", minutes: LINK_DEFAULT });
const choices = useLinkTimes();
watch(open, (value) => {
  if (!value) return;
  const day = form?.day ?? localDay();
  Object.assign(fields, {
    title: form?.title ?? t("attendance.class_of", { day: weekday(day) }),
    day,
    minutes: LINK_DEFAULT,
  });
});

async function save() {
  const body = { title: fields.title.trim(), day: fields.day };
  const saved = await run(
    () =>
      form
        ? api.patch<{ id?: string }>(`/admin/attendance/${form.id}`, body)
        : api.post<{ id?: string }>(`/admin/cohorts/${auth.cohortId}/attendance`, {
            ...body,
            minutes: +fields.minutes,
          }),
    t(form ? "common.saved" : "attendance.created"),
  );
  if (!saved) return;
  open.value = false;
  emit("saved", form?.id ?? saved.id!);
}
</script>

<template>
  <UiDialog
    v-model="open"
    :title="$t(form ? 'attendance.edit' : 'attendance.new')"
    :text="form ? undefined : $t('attendance.new_text', { group: auth.cohort?.name })"
  >
    <form class="space-y-4" @submit.prevent="save">
      <UiInput v-model="fields.title" small icon="pencil" required :maxlength="120" :label="$t('attendance.name')" />
      <UiDate v-model="fields.day" small long :max="localDay()" :label="$t('attendance.day')" />
      <UiSelect
        v-if="!form"
        v-model="fields.minutes"
        small
        icon="timer"
        :label="$t('attendance.lasts')"
        :options="choices"
      />
      <div class="grid grid-cols-2 gap-2">
        <UiButton type="submit" size="form" :loading="busy" :disabled="fields.title.trim().length < 2 || !fields.day">
          {{ $t(form ? "common.save" : "attendance.make") }}
        </UiButton>
        <UiButton size="form" variant="plain" @click="open = false">{{ $t("admin.cancel") }}</UiButton>
      </div>
    </form>
  </UiDialog>
</template>
