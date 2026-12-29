<!-- <AdminMotivationDialog v-model="open" :item="item" :program-id="id" @done="refresh()" /> → adds, edits or deletes a quote, video or reel -->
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
  kind: "short" as MotivationItem["kind"],
  title: "",
  text: "",
  arabic: "",
  source: "",
  video: "",
});
const length = reactive({ videoId: "", seconds: 0, reading: false });
const quote = computed(() => form.kind === "quote");
const videoId = computed(() => (quote.value ? null : youtubeId(form.video)));
const kinds = computed(() =>
  (["short", "video", "quote"] as const).map((value) => ({ value, label: t(`admin.motivation.kind.${value}`) })),
);

watch(open, (on) => {
  if (!on) return;
  removing.value = false;
  error.value = null;
  Object.assign(form, {
    kind: item?.kind ?? "short",
    title: item?.title ?? "",
    text: item?.text ?? "",
    arabic: item?.arabic ?? "",
    source: item?.source ?? "",
    video: item?.videoId ? `https://youtu.be/${item.videoId}` : "",
  });
  Object.assign(length, { videoId: item?.videoId ?? "", seconds: item?.durationSeconds ?? 0, reading: false });
});

// A link of a reel chooses the reel by itself.
watch(
  () => form.video,
  (link) => {
    error.value = null;
    if (!item && link.includes("/shorts/")) form.kind = "short";
    else if (!item && link.includes("watch?")) form.kind = "video";
  },
);

// The length is read from YouTube.
watch(videoId, async (id) => {
  if (!id || (id === length.videoId && length.seconds)) return;
  Object.assign(length, { videoId: id, seconds: 0, reading: true });
  const seconds = await detectYouTubeDuration(id).catch(() => 0);
  if (length.videoId === id) Object.assign(length, { seconds, reading: false });
});

async function save() {
  error.value = quote.value || videoId.value ? null : t("admin.bad_video");
  if (error.value) return;
  const body = quote.value
    ? { text: form.text.trim(), arabic: form.arabic.trim() || null, source: form.source.trim() || null }
    : { title: form.title.trim(), videoId: videoId.value, durationSeconds: length.seconds || null };
  const all = { ...body, status: "published" };
  const done = await run(
    () =>
      item
        ? api.patch(`/admin/motivation/items/${item.id}`, all)
        : api.post("/admin/motivation/items", { programId, kind: form.kind, ...all }),
    t(item ? "common.saved" : "admin.motivation.published"),
  );
  if (!done) return;
  open.value = false;
  emit("done");
}

async function remove() {
  if (!removing.value) return void (removing.value = true);
  if (!(await run(() => api.delete(`/admin/motivation/items/${item!.id}`), t("admin.deleted")))) return;
  open.value = false;
  emit("done");
}
</script>

<template>
  <UiDialog
    v-model="open"
    :title="$t(item ? 'admin.motivation.edit' : 'admin.motivation.new')"
    :text="item ? undefined : $t('admin.motivation.new_text')"
  >
    <form class="space-y-4" @submit.prevent="save">
      <AdminSegment v-if="!item" v-model="form.kind" wide :options="kinds" :label="$t('admin.motivation.what')" />
      <template v-if="quote">
        <UiInput v-model="form.arabic" small :rows="2" quran :maxlength="1000" :label="$t('admin.motivation.arabic')" />
        <UiInput
          v-model="form.text"
          small
          required
          :rows="2"
          :maxlength="1000"
          :label="$t('admin.motivation.meaning')"
        />
        <UiInput v-model="form.source" small icon="file-text" :maxlength="200" :label="$t('admin.motivation.source')" />
      </template>
      <template v-else>
        <UiInput
          v-model="form.video"
          small
          ltr
          required
          icon="link"
          :error="error"
          :label="$t('admin.plan.video')"
          :placeholder="form.kind === 'short' ? 'https://youtube.com/shorts/' : 'https://youtu.be/'"
        />
        <UiInput v-model="form.title" small required icon="pencil" :maxlength="200" :label="$t('admin.name')" />
        <div v-if="videoId" class="flex items-center gap-4 rounded-xl bg-wash p-3">
          <UiVideoCover
            plain
            :reel="form.kind === 'short'"
            :video-id="videoId"
            :class="form.kind === 'short' ? 'w-20' : 'w-36'"
          />
          <span class="text-[14px] font-semibold text-acc" role="status">
            {{ length.reading ? $t("admin.lessons.reading") : length.seconds ? duration(length.seconds) : "" }}
          </span>
        </div>
      </template>
      <div class="flex flex-wrap gap-2">
        <UiButton type="submit" size="form" class="flex-1" :disabled="length.reading && !quote" :loading="busy">
          {{ $t(item ? "common.save" : "admin.publish") }}
        </UiButton>
        <UiButton size="form" variant="plain" class="flex-1" @click="open = false">{{ $t("admin.cancel") }}</UiButton>
        <UiButton v-if="item" size="form" variant="danger" :disabled="busy" @click="remove">
          {{ $t(removing ? "admin.delete_sure" : "admin.delete") }}
        </UiButton>
      </div>
    </form>
  </UiDialog>
</template>
