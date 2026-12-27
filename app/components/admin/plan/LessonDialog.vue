<!-- <AdminPlanLessonDialog v-model="open" :lesson="lesson" :section-id="id" @done="refresh()" /> → adds or edits a video lesson -->
<script setup lang="ts">
import type { PlanLesson } from "~~/shared/types/admin";

// `sections` is given when the place of a new lesson can be chosen.
const { lesson, sectionId, sections } = defineProps<{
  lesson: PlanLesson | null;
  sectionId: string;
  sections?: Array<{ value: string; label: string }>;
}>();
const emit = defineEmits<{ done: [] }>();
const open = defineModel<boolean>();
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const removing = ref(false);
const place = ref("");
const form = reactive({ title: "", video: "", minutes: null as number | null, description: "" });
const error = ref<string | null>(null);
const cover = computed(() => youtubeId(form.video));
// Length of the video in seconds, read from YouTube. A lesson without it can never be finished.
const length = ref(0);
const reading = ref(false);
let asked = 0;
watch([cover, open], async ([videoId, on]) => {
  const turn = ++asked;
  length.value = 0;
  reading.value = false;
  if (!on || !videoId || (videoId === lesson?.videoId && lesson.durationSeconds)) return;
  reading.value = true;
  const seconds = await detectYouTubeDuration(videoId);
  if (turn !== asked) return;
  reading.value = false;
  length.value = seconds;
  if (seconds) form.minutes = Math.max(1, Math.round(seconds / 60));
});

watch(open, (on) => {
  if (!on) return;
  error.value = null;
  removing.value = false;
  place.value = sectionId;
  Object.assign(form, {
    title: lesson?.title ?? "",
    video: lesson?.videoId ? `https://youtu.be/${lesson.videoId}` : "",
    minutes: lesson?.durationSeconds ? Math.max(1, Math.round(lesson.durationSeconds / 60)) : null,
    description: lesson?.description ?? "",
  });
});

// `more` keeps the dialog open for the next lesson.
async function save(more = false) {
  const videoId = form.video.trim() ? youtubeId(form.video) : null;
  error.value = form.video.trim() && !videoId ? t("admin.bad_video") : null;
  if (error.value) return;
  // The exact length is kept unless other minutes were typed.
  const exact = length.value || (videoId === lesson?.videoId ? lesson?.durationSeconds : 0) || 0;
  const seconds = exact && Math.max(1, Math.round(exact / 60)) === form.minutes ? exact : (form.minutes ?? 0) * 60;
  if (videoId && !seconds) {
    error.value = t("admin.lessons.need_minutes");
    return;
  }
  const body = {
    title: form.title.trim(),
    videoId,
    description: form.description,
    durationSeconds: seconds,
  };
  if (
    !(await run(
      () =>
        lesson
          ? api.patch(`/admin/lessons/${lesson.id}`, body)
          : api.post(`/admin/sections/${place.value}/lessons`, body),
      t("common.saved"),
    ))
  )
    return;
  if (more) Object.assign(form, { title: "", video: "", minutes: null, description: "" });
  else open.value = false;
  emit("done");
}

async function remove() {
  if (!removing.value) return void (removing.value = true);
  if (!(await run(() => api.delete(`/admin/lessons/${lesson!.id}`), t("admin.deleted")))) return;
  open.value = false;
  emit("done");
}
</script>

<template>
  <UiDialog v-model="open" :title="$t(lesson ? 'admin.plan.edit_lesson' : 'admin.plan.new_lesson')">
    <form class="space-y-4" @submit.prevent="save()">
      <UiSelect
        v-if="sections"
        v-model="place"
        small
        icon="layers"
        :label="$t('admin.lessons.place')"
        :options="sections"
      />
      <UiInput v-model="form.title" small required icon="play" :maxlength="300" :label="$t('admin.plan.lesson_name')" />
      <div class="grid gap-4 md:grid-cols-[1fr_140px]">
        <UiInput
          v-model="form.video"
          small
          ltr
          icon="link"
          :error="error"
          :label="$t('admin.plan.video')"
          placeholder="https://youtu.be/"
        />
        <UiInput
          v-model="form.minutes"
          small
          type="number"
          icon="clock"
          :max="1440"
          :label="$t('admin.minutes')"
          :help="reading ? $t('admin.lessons.reading') : undefined"
        />
      </div>
      <UiVideoCover v-if="cover" :video-id="cover" class="mx-auto w-full max-w-[260px]" />
      <UiInput v-model="form.description" small :rows="3" :maxlength="4000" :label="$t('admin.plan.about')" />
      <div class="flex flex-wrap gap-2">
        <UiButton type="submit" size="form" class="flex-1" :loading="busy || reading">{{ $t("common.save") }}</UiButton>
        <UiButton
          v-if="!lesson"
          size="form"
          variant="plain"
          class="flex-1"
          :disabled="busy || reading || !form.title.trim()"
          @click="save(true)"
        >
          {{ $t("admin.lessons.save_more") }}
        </UiButton>
        <UiButton v-else size="form" variant="plain" class="flex-1" @click="open = false">
          {{ $t("admin.cancel") }}
        </UiButton>
        <UiButton v-if="lesson" size="form" variant="danger" :disabled="busy" @click="remove">
          {{ $t(removing ? "admin.delete_sure" : "admin.delete") }}
        </UiButton>
      </div>
    </form>
  </UiDialog>
</template>
