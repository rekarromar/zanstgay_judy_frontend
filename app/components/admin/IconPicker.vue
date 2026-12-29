<!-- <AdminIconPicker v-model="form.icon" :subject="form" /> → choose or upload the icon of a subject; null lets the site pick one -->
<script setup lang="ts">
const { subject } = defineProps<{ subject: { title: string; field: string } }>();
const icon = defineModel<string | null>();
const open = ref(false);
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const failed = ref(false);
watch(open, () => (failed.value = false));
const state = computed(() => {
  if (!icon.value) return t("admin.plan.icon_auto");
  return t(iconFile(icon.value) ? "admin.plan.icon_uploaded" : "admin.plan.icon_chosen");
});

function choose(value: string | null) {
  icon.value = value;
  open.value = false;
}

async function upload(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  const picture = await iconPicture(file).catch(() => null);
  failed.value = !picture;
  if (!picture) return;
  const body = new FormData();
  body.append("file", picture, "icon.png");
  const sent = await run(() => api.post<{ icon: string }>("/admin/subject-icons", body));
  if (sent) choose(sent.icon);
}
</script>

<template>
  <UiField small :label="$t('admin.plan.icon')">
    <button
      type="button"
      class="flex h-[45px] w-full items-center gap-2.5 rounded-[10px] border border-field bg-card px-2.5 text-start text-[15px] hover:border-acc"
      @click="open = true"
    >
      <UiSubjectIcon size="small" :subject="{ ...subject, icon }" />
      <span class="flex-1">{{ state }}</span>
      <Icon name="lucide:pencil" class="text-[17px] text-acc" />
    </button>
    <UiDialog v-model="open" :title="$t('admin.plan.icon')" :text="subject.title">
      <label
        class="flex min-h-[76px] cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-field px-4 py-3 hover:border-acc hover:bg-wash/60 has-focus-visible:border-acc"
      >
        <UiSubjectIcon v-if="iconFile(icon)" size="large" :subject="{ ...subject, icon }" />
        <Icon
          v-else
          :name="busy ? 'lucide:loader-circle' : 'lucide:upload'"
          class="shrink-0 text-[26px] text-acc"
          :class="busy && 'animate-spin'"
        />
        <span class="min-w-0 flex-1">
          <b class="block text-[15px] font-semibold text-acc">{{ $t("admin.plan.icon_upload") }}</b>
          <span class="block text-[13.5px] text-mut">{{ $t("admin.plan.icon_help") }}</span>
        </span>
        <input
          type="file"
          class="sr-only"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          :aria-label="$t('admin.plan.icon_upload')"
          :disabled="busy"
          @change="upload"
        />
      </label>
      <p v-if="failed" role="alert" class="mt-2 text-[14px] text-clay">{{ $t("admin.plan.icon_bad") }}</p>
      <h3 class="mb-2 mt-5 text-[14px] font-semibold text-mut">{{ $t("admin.plan.icon_ready") }}</h3>
      <div class="grid grid-cols-6 gap-2">
        <button
          v-for="name in SUBJECT_ICONS"
          :key="name"
          type="button"
          class="grid aspect-square place-items-center rounded-xl hover:bg-wash"
          :class="name === icon && 'ring-2 ring-pri'"
          :aria-label="name"
          :aria-pressed="name === icon"
          @click="choose(name)"
        >
          <UiSubjectIcon :subject="{ ...subject, icon: name }" />
        </button>
      </div>
      <UiButton size="form" variant="plain" block class="mt-4" @click="choose(null)">
        {{ $t("admin.plan.icon_auto") }}
      </UiButton>
    </UiDialog>
  </UiField>
</template>
