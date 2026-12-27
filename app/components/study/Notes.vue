<!-- <StudyNotes :lesson-id="id" :note="lesson.note" /> → private notes, saved while writing -->
<script setup lang="ts">
const { lessonId, note } = defineProps<{ lessonId: string; note: { id: string; body: string } | null }>();
const api = useApi();
const toast = useToast();
const id = ref(note?.id ?? null);
const body = ref(note?.body ?? "");
const state = ref<"" | "saving" | "saved">("");
let queue = Promise.resolve();

// One save at a time, so a new note is never made twice.
async function write(text: string) {
  state.value = "saving";
  try {
    if (!text && id.value) {
      await api.delete(`/me/notes/${id.value}`);
      id.value = null;
    } else if (text && id.value) await api.patch(`/me/notes/${id.value}`, { body: text });
    else if (text) id.value = (await api.post<{ id: string }>("/me/notes", { lessonId, body: text })).id;
    state.value = "saved";
  } catch (error) {
    state.value = "";
    toast.fail(error);
  }
}
const save = () => (queue = queue.then(() => write(body.value.trim())));
watchDebounced(body, save, { debounce: 900 });
</script>

<template>
  <UiCard>
    <div class="mb-3 flex items-center justify-between">
      <h2 class="text-h3 font-bold">{{ $t("study.notes") }}</h2>
      <span class="text-[15px] text-mut" aria-live="polite">{{ state ? $t(`study.note_${state}`) : "" }}</span>
    </div>
    <UiInput v-model="body" :rows="3" icon="pencil" :maxlength="5000" :placeholder="$t('study.notes_write')" />
  </UiCard>
</template>
