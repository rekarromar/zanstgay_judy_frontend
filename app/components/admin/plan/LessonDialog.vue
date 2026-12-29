<!-- The same editor works from a subject, the library and checklist links. -->
<script setup lang="ts">
import type { PlanLesson } from "~~/shared/types/admin";

const { lesson, sectionId, sections, subjectId, shared } = defineProps<{
  lesson: PlanLesson | null;
  sectionId: string;
  subjectId?: string;
  shared?: number;
  sections?: Array<{ value: string; label: string; uses?: number }>;
}>();
const emit = defineEmits<{ done: [lessonId?: string] }>();
const open = defineModel<boolean>();
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const removing = ref(false);
const place = ref("");
const form = reactive(recordingForm());
const snapshot = () => JSON.stringify([form.title, form.video, form.description, form.minutes, place.value]);
const initial = ref("");
const uses = computed(() => shared ?? sections?.find((row) => row.value === place.value)?.uses ?? 1);
const discard = useUnsaved(() => !!open.value && !!initial.value && snapshot() !== initial.value);
const dialog = computed({
  get: () => !!open.value,
  set: (value) => {
    if (value || (!busy.value && discard())) open.value = value;
  },
});
const canSave = computed(
  () =>
    !!form.title.trim() &&
    (!!place.value || (!!subjectId && !sections?.length)) &&
    !videoProblem(form) &&
    (!form.reading || !!form.minutes),
);
watch(
  open,
  (on) => {
    if (!on) return;
    removing.value = false;
    place.value = sectionId;
    Object.assign(form, recordingForm(lesson));
    initial.value = snapshot();
  },
  { immediate: true },
);

async function save(more = false) {
  if (!canSave.value) return;
  const body = recordingBody(form);
  const first = place.value.startsWith("first:") ? place.value.slice(6) : !place.value ? subjectId : null;
  const result = await run(
    () =>
      lesson
        ? api.patch<{ id: string }>(`/admin/lessons/${lesson.id}`, body)
        : api.post<{ id: string; sectionId?: string }>(
            first ? `/admin/subjects/${first}/first-lesson` : `/admin/sections/${place.value}/lessons`,
            body,
          ),
    t("common.saved"),
  );
  if (!result) return;
  if (more) {
    Object.assign(form, recordingForm());
    if ("sectionId" in result && typeof result.sectionId === "string") place.value = result.sectionId;
    initial.value = snapshot();
  } else open.value = false;
  emit("done", result.id);
}

async function remove() {
  if (!(await run(() => api.delete(`/admin/lessons/${lesson!.id}`), t("admin.deleted")))) return;
  open.value = false;
  removing.value = false;
  emit("done");
}
</script>

<template>
  <UiDialog v-model="dialog" :title="$t(lesson ? 'admin.plan.edit_lesson' : 'admin.plan.new_lesson')">
    <form class="space-y-4" @submit.prevent="save()">
      <UiSelect
        v-if="sections?.length"
        v-model="place"
        small
        icon="layers"
        :label="$t('admin.lessons.place')"
        :options="[{ value: '', label: $t('admin.choose') }, ...sections]"
      />
      <p v-if="uses > 1" class="rounded-xl bg-goldbg p-3 text-[14px] text-gold">
        {{ $t("guide.shared", { count: num(uses) }) }}
      </p>
      <p
        v-if="!lesson && (place.startsWith('first:') || (!place && subjectId && !sections?.length))"
        class="text-[14px] text-mut"
      >
        {{ $t("guide.autoSection") }}
      </p>
      <AdminRecordingFields :form="form" />
      <div class="flex flex-wrap gap-2">
        <UiButton type="submit" size="form" class="flex-1" :disabled="!canSave" :loading="busy">
          {{ $t("common.save") }}
        </UiButton>
        <UiButton
          v-if="!lesson"
          size="form"
          variant="plain"
          class="flex-1"
          :disabled="busy || !canSave"
          @click="save(true)"
        >
          {{ $t("admin.lessons.save_more") }}
        </UiButton>
        <UiButton v-else size="form" variant="plain" class="flex-1" @click="dialog = false">
          {{ $t("admin.cancel") }}
        </UiButton>
        <UiButton v-if="lesson" size="form" variant="danger" :disabled="busy" @click="removing = true">
          {{ $t("admin.delete") }}
        </UiButton>
      </div>
    </form>
  </UiDialog>
  <AdminConfirm
    v-model="removing"
    :title="$t('admin.delete_title', { name: lesson?.title ?? '' })"
    :text="$t('guide.removeLesson')"
    :action="$t('admin.delete')"
    :busy="busy"
    @confirm="remove"
  />
</template>
