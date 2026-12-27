<!-- <AdminMotivationDialog v-model="open" :item="item" kind="video" :program-id="id" @done="refresh()" /> → adds, edits, plans or deletes a video, short or quote -->
<script setup lang="ts">
import type { MotivationItem } from "~~/shared/types/admin";

const { item, programId } = defineProps<{ item: MotivationItem | null; programId: string }>();
const emit = defineEmits<{ done: [] }>();
const open = defineModel<boolean>();
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const removing = ref(false);
const error = ref<string | null>(null);
const form = reactive({
  kind: "video" as MotivationItem["kind"],
  title: "",
  text: "",
  arabic: "",
  source: "",
  video: "",
  minutes: null as number | null,
  seconds: null as number | null,
  day: "",
  time: "",
});
const planned = computed(() => item?.post?.status === "scheduled");

watch(open, (on) => {
  if (!on) return;
  removing.value = false;
  error.value = null;
  const { day, time } = planned.value ? fromMoment(item!.post!.publishAt) : { day: "", time: "" };
  const seconds = item?.durationSeconds ?? null;
  Object.assign(form, {
    kind: item?.kind ?? "video",
    title: item?.title ?? "",
    text: item?.text ?? "",
    arabic: item?.arabic ?? "",
    source: item?.source ?? "",
    video: item?.videoId ? `https://youtu.be/${item.videoId}` : "",
    minutes: seconds === null ? null : Math.floor(seconds / 60),
    seconds: seconds === null ? null : seconds % 60,
    day,
    time: time || "09:00",
  });
});

// Without a day the item stays as it is; with a day it is planned or moved.
async function save() {
  const quote = form.kind === "quote";
  const videoId = quote ? null : youtubeId(form.video);
  error.value = quote || videoId ? null : t("admin.bad_video");
  if (error.value) return;
  const body = quote
    ? { text: form.text.trim(), arabic: form.arabic.trim() || null, source: form.source.trim() || null }
    : { title: form.title.trim(), videoId, durationSeconds: (form.minutes ?? 0) * 60 + (form.seconds ?? 0) || null };
  const posts = `/admin/programs/${programId}/motivation/posts`;
  const done = await run(async () => {
    const id =
      item?.id ??
      (
        await api.post<{ id: string }>("/admin/motivation/items", {
          programId,
          kind: form.kind,
          status: "draft",
          ...body,
        })
      ).id;
    if (item) await api.patch(`/admin/motivation/items/${id}`, body);
    const at = { day: form.day, ...(!quote && { time: form.time }) };
    if (planned.value && form.day) await api.patch(`${posts}/${item!.post!.id}`, at);
    else if (planned.value) await api.delete(`${posts}/${item!.post!.id}`);
    else if (form.day) await api.post(posts, { itemId: id, ...at });
  }, t("common.saved"));
  emit("done");
  if (done) open.value = false;
}

async function remove() {
  if (!removing.value) return void (removing.value = true);
  if (!(await run(() => api.delete(`/admin/motivation/items/${item!.id}`), t("admin.deleted")))) return;
  open.value = false;
  emit("done");
}
</script>

<template>
  <UiDialog v-model="open" :title="$t(item ? 'admin.motivation.edit' : 'admin.motivation.new_video')">
    <form class="space-y-4" @submit.prevent="save">
      <template v-if="form.kind === 'quote'">
        <UiInput v-model="form.arabic" small :rows="2" quran :maxlength="1000" :label="$t('admin.motivation.arabic')" />
        <UiInput v-model="form.text" small :rows="2" :maxlength="1000" :label="$t('admin.motivation.meaning')" />
        <UiInput v-model="form.source" small icon="file-text" :maxlength="200" :label="$t('admin.motivation.source')" />
      </template>
      <template v-else>
        <AdminSegment
          v-if="!item"
          v-model="form.kind"
          wide
          :options="[
            { value: 'video', label: $t('admin.motivation.kind.video') },
            { value: 'short', label: $t('admin.motivation.kind.short') },
          ]"
        />
        <UiInput v-model="form.title" small required icon="pencil" :maxlength="200" :label="$t('admin.name')" />
        <UiInput
          v-model="form.video"
          small
          ltr
          required
          icon="link"
          :error="error"
          :label="$t('admin.plan.video')"
          placeholder="https://youtu.be/"
        />
        <div class="grid grid-cols-2 gap-3">
          <UiInput v-model="form.minutes" small type="number" icon="clock" :max="1439" :label="$t('admin.minutes')" />
          <UiInput v-model="form.seconds" small type="number" icon="clock" :max="59" :label="$t('admin.seconds')" />
        </div>
      </template>
      <div
        v-if="item?.post?.status !== 'sent' || form.kind === 'quote'"
        class="grid gap-3"
        :class="form.kind !== 'quote' && 'grid-cols-2'"
      >
        <UiDate
          v-model="form.day"
          small
          long
          :min="localDay()"
          :label="$t('admin.motivation.send_day')"
          :placeholder="$t('admin.motivation.no_day')"
        />
        <UiDate v-if="form.kind !== 'quote'" v-model="form.time" small time :label="$t('admin.time')" />
      </div>
      <button
        v-if="form.day"
        type="button"
        class="!mt-2 text-[14px] font-semibold text-acc hover:underline"
        @click="form.day = ''"
      >
        {{ $t("admin.motivation.clear_day") }}
      </button>
      <div class="flex flex-wrap gap-2">
        <UiButton type="submit" size="form" class="flex-1" :loading="busy">{{ $t("common.save") }}</UiButton>
        <UiButton size="form" variant="plain" class="flex-1" @click="open = false">{{ $t("admin.cancel") }}</UiButton>
        <UiButton v-if="item" size="form" variant="danger" :disabled="busy" @click="remove">
          {{ $t(removing ? "admin.delete_sure" : "admin.delete") }}
        </UiButton>
      </div>
    </form>
  </UiDialog>
</template>
