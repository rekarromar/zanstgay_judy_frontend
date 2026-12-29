<!-- Lesson entry shared by the subject guide and the single lesson editor. -->
<script setup lang="ts">
import type { RecordingForm } from "~/utils/recording";

const { form } = defineProps<{ form: RecordingForm; optional?: boolean }>();
const { t } = useI18n();
const cover = computed(() => youtubeId(form.video));
const issue = computed(() => videoProblem(form));
watch(
  cover,
  (videoId, previous, cleanup) => {
    if (previous === undefined && videoId === form.measuredId && form.length) return;
    let active = true;
    if (previous !== undefined && previous !== videoId) {
      form.length = 0;
      form.minutes = null;
    }
    form.reading = !!videoId;
    if (!videoId) return;
    const timer = setTimeout(async () => {
      const length = await detectYouTubeDuration(videoId).catch(() => 0);
      if (!active || cover.value !== videoId) return;
      form.reading = false;
      form.length = length;
      form.measuredId = videoId;
      if (length && !form.minutes) form.minutes = Math.max(1, Math.round(length / 60));
    }, 350);
    cleanup(() => {
      active = false;
      form.reading = false;
      clearTimeout(timer);
    });
  },
  { immediate: true },
);
</script>

<template>
  <div class="space-y-4">
    <UiInput
      v-model="form.title"
      small
      :required="!optional || !!form.video || !!form.description"
      icon="play"
      :maxlength="300"
      :label="t('admin.plan.lesson_name')"
    />
    <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_132px]">
      <UiInput
        v-model="form.video"
        small
        ltr
        icon="link"
        :error="issue === 'admin.bad_video' ? t(issue) : null"
        :label="t('admin.plan.video')"
        placeholder="https://youtu.be/"
        :help="!form.video ? t('guide.videoHelp') : undefined"
      />
      <UiInput
        v-model="form.minutes"
        small
        type="number"
        icon="clock"
        :disabled="!cover"
        :max="1440"
        :label="t('admin.minutes')"
        :help="form.reading ? t('admin.lessons.reading') : undefined"
        :error="issue === 'admin.lessons.need_minutes' ? t(issue) : null"
      />
    </div>
    <div v-if="cover" class="flex items-center gap-3 rounded-xl bg-wash p-3">
      <UiVideoCover :video-id="cover" plain class="w-28" />
      <span class="text-[14px] font-semibold text-acc" role="status">
        {{
          form.reading
            ? t("admin.lessons.reading")
            : form.minutes
              ? duration(recordingBody(form).durationSeconds)
              : t("admin.lessons.need_minutes")
        }}
      </span>
    </div>
    <details :open="!!form.description" class="text-[14px]">
      <summary class="font-semibold text-acc">{{ t("admin.plan.about") }} · {{ t("desk.optional") }}</summary>
      <UiInput
        v-model="form.description"
        class="mt-2"
        small
        :rows="3"
        :maxlength="4000"
        :label="t('admin.plan.about')"
      />
    </details>
  </div>
</template>
