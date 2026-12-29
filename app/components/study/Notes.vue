<!-- <StudyNotes :lesson-id="id" :note="lesson.note" /> → private notes, saved while writing -->
<script setup lang="ts">
const { lessonId, note } = defineProps<{ lessonId: string; note: { id: string; body: string } | null }>();
const api = useApi();
const { t } = useI18n();
const id = ref(note?.id ?? null);
const body = ref(note?.body ?? "");
const state = ref<"" | "saving" | "saved" | "failed">("");
const saved = ref(body.value.trim());
const dirty = computed(() => body.value.trim() !== saved.value);
let timer: ReturnType<typeof setTimeout> | undefined;
let queue = Promise.resolve();

// One save at a time, so a new note is never made twice.
async function write(text: string) {
  if (saved.value === text) {
    state.value = "saved";
    return;
  }
  state.value = "saving";
  try {
    if (!text && id.value) {
      await api.delete(`/me/notes/${id.value}`);
      id.value = null;
    } else if (text && id.value) await api.patch(`/me/notes/${id.value}`, { body: text });
    else if (text) id.value = (await api.post<{ id: string }>("/me/notes", { lessonId, body: text })).id;
    saved.value = text;
    state.value = dirty.value ? "saving" : "saved";
  } catch {
    state.value = "failed";
  }
}
function save() {
  clearTimeout(timer);
  return (queue = queue.then(() => write(body.value.trim())));
}
watch(body, () => {
  clearTimeout(timer);
  state.value = "saving";
  timer = setTimeout(save, 900);
});
async function leave() {
  if (!dirty.value && state.value !== "saving") return true;
  await save();
  return !dirty.value || window.confirm(t("watching.notesLeave"));
}
onBeforeRouteLeave(leave);
onBeforeRouteUpdate(leave);
useEventListener(import.meta.client ? document : null, "visibilitychange", () => {
  if (document.hidden && dirty.value) void save();
});
useEventListener(import.meta.client ? window : null, "beforeunload", (event) => {
  if (!dirty.value) return;
  event.preventDefault();
  event.returnValue = true;
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <UiCard>
    <div class="mb-3 flex items-center justify-between">
      <h2 class="text-h3 font-bold">{{ $t("study.notes") }}</h2>
      <span class="text-[15px] text-mut" aria-live="polite">
        {{ state && state !== "failed" ? $t(`study.note_${state}`) : "" }}
      </span>
    </div>
    <div
      v-if="state === 'failed'"
      role="alert"
      class="mb-3 flex flex-wrap items-center justify-between gap-2 text-[15px] text-clay"
    >
      {{ t("watching.notesFailed") }}
      <UiButton size="sm" variant="plain" @click="save">{{ t("common.retry") }}</UiButton>
    </div>
    <UiInput v-model="body" :rows="3" icon="pencil" :maxlength="5000" :placeholder="$t('study.notes_write')" />
  </UiCard>
</template>
