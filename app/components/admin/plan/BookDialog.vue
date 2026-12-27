<!-- <AdminPlanBookDialog v-model="open" title="…" :choices="books" @chosen="(bookId) => …" /> → makes a new book with its PDF, or picks one from `choices` -->
<script setup lang="ts">
const { choices = [] } = defineProps<{
  title: string;
  text?: string;
  choices?: Array<{ value: string; label: string }>;
}>();
const emit = defineEmits<{ chosen: [bookId: string] }>();
const open = defineModel<boolean>();
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const kind = ref<"new" | "ready">("new");
const readyId = ref("");
const empty = () => ({
  title: "",
  author: "",
  field: "quran",
  pageCount: null as number | null,
  filePath: null as string | null,
});
const form = reactive(empty());
watch(open, () => {
  kind.value = "new";
  readyId.value = "";
  Object.assign(form, empty());
});

async function save() {
  let id = readyId.value;
  if (kind.value === "new") {
    const { filePath, ...rest } = form;
    const body = {
      ...rest,
      title: form.title.trim(),
      pageCount: form.pageCount || null,
      ...(filePath && { filePath }),
    };
    const made = await run(() => api.post<{ id: string }>("/admin/books", body), t("common.saved"));
    if (!made) return;
    id = made.id;
  }
  open.value = false;
  emit("chosen", id);
}
</script>

<template>
  <UiDialog v-model="open" :title="title" :text="text">
    <form class="space-y-4" @submit.prevent="save">
      <AdminSegment
        v-if="choices.length"
        v-model="kind"
        wide
        :options="[
          { value: 'new', label: $t('admin.books.new') },
          { value: 'ready', label: $t('admin.books.ready') },
        ]"
      />
      <UiSelect
        v-if="kind === 'ready'"
        v-model="readyId"
        small
        icon="book-open"
        :label="$t('admin.books.one')"
        :options="[{ value: '', label: $t('admin.choose') }, ...choices]"
      />
      <template v-else>
        <UiInput v-model="form.title" small required icon="book-open" :maxlength="200" :label="$t('admin.name')" />
        <UiInput v-model="form.author" small icon="user" :maxlength="200" :label="$t('admin.books.author')" />
        <div class="grid grid-cols-2 gap-3">
          <UiSelect
            v-model="form.field"
            small
            :label="$t('admin.plan.field')"
            :options="FIELD_IDS.map((value) => ({ value, label: $t(`admin.field.${value}`) }))"
          />
          <UiInput v-model="form.pageCount" small type="number" :max="20000" :label="$t('admin.books.pages')" />
        </div>
        <AdminUpload v-model="form.filePath" :label="$t('admin.pdf')" />
      </template>
      <div class="grid grid-cols-2 gap-2">
        <UiButton type="submit" size="form" :disabled="kind === 'ready' && !readyId" :loading="busy">
          {{ $t("admin.add") }}
        </UiButton>
        <UiButton size="form" variant="plain" @click="open = false">{{ $t("admin.cancel") }}</UiButton>
      </div>
    </form>
  </UiDialog>
</template>
