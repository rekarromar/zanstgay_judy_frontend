<!-- <AdminQuoteForm :program-id="id" :day="day" time="08:00" @done="refresh()" /> → writes a quote and plans it for a day -->
<script setup lang="ts">
const { programId, day = "", time = "08:00" } = defineProps<{ programId: string; day?: string; time?: string }>();
const emit = defineEmits<{ done: [] }>();
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const tomorrow = () => localDay(new Date(Date.now() + 86_400_000));
const form = reactive({ arabic: "", text: "", source: "", day: day || tomorrow() });
watch(
  () => day,
  (value) => value && (form.day = value),
);
// A quote already saved is not added twice when its day was taken.
let saved = "";

async function save() {
  const { day: chosen, ...quote } = form;
  const done = await run(async () => {
    const body = { ...quote, arabic: quote.arabic.trim() || null, source: quote.source.trim() || null };
    if (saved) await api.patch(`/admin/motivation/items/${saved}`, body);
    else saved = (await api.post<{ id: string }>("/admin/motivation/items", { programId, kind: "quote", ...body })).id;
    return api.post(`/admin/programs/${programId}/motivation/posts`, { itemId: saved, day: chosen });
  }, t("admin.motivation.planned_done"));
  if (!done) return;
  saved = "";
  Object.assign(form, { arabic: "", text: "", source: "" });
  emit("done");
}
</script>

<template>
  <form class="space-y-4" @submit.prevent="save">
    <UiInput
      v-model="form.arabic"
      small
      icon="book-open"
      class="[&_input]:font-quran"
      :maxlength="1000"
      :label="$t('admin.motivation.arabic')"
    />
    <UiInput
      v-model="form.text"
      small
      required
      icon="pencil"
      :maxlength="1000"
      :label="$t('admin.motivation.meaning')"
    />
    <UiInput v-model="form.source" small icon="file-text" :maxlength="200" :label="$t('admin.motivation.source')" />
    <UiDate v-model="form.day" small long :min="localDay()" :label="$t('admin.day')" />
    <div>
      <p class="mb-2 text-[14px] font-semibold leading-6">{{ $t("admin.motivation.preview") }}</p>
      <div class="relative isolate overflow-hidden rounded-xl p-4 pb-[21px] pt-5">
        <UiScene class="-z-10" />
        <div class="rounded-xl bg-[#eef2f7]/95 px-3.5 py-2.5 text-[13px] leading-[23px] text-[#2f2c28] shadow-lg">
          <p class="flex justify-between text-[12px] text-[#665f56]">
            <span>{{ $t("common.name") }}</span>
            <span>{{ clock(toMoment(localDay(), time)) }}</span>
          </p>
          <b class="block font-semibold">{{ $t("admin.motivation.today_quote") }}</b>
          <p class="min-h-[23px] break-words">{{ form.text }}</p>
        </div>
      </div>
    </div>
    <UiButton type="submit" size="form" block :disabled="!form.text.trim() || !form.day" :loading="busy">
      {{ $t("admin.motivation.plan") }}
    </UiButton>
  </form>
</template>
