<script setup lang="ts">
import type { PlanItem } from "~~/shared/types/admin";

interface Book {
  id: string;
  title: string;
  author: string | null;
  field: string | null;
  pageCount: number | null;
  hasFile: boolean;
}

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.books.title") });
const api = useApi();
const auth = useAdminAuthStore();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<Book[]>("/admin/books");
const LIMIT = 20;
const page = ref(1);
const text = ref("");
watch(text, () => (page.value = 1));
const plan = usePlanPlaces();
const { stages, terms, items, holders, stageId, termId, nameOf, isHere } = plan;
// The tab of books the plan does not use yet.
const NONE = "none";
const tabs = computed(() => {
  const loose = (data.value ?? []).filter((book) => !usesOf(book).length).length;
  const list = [
    { id: "", name: t("admin.books.every") },
    ...stages.value.map((stage) => ({ id: stage.id, name: stage.name })),
  ];
  return loose ? [...list, { id: NONE, name: t("admin.books.loose", { count: num(loose) }) }] : list;
});
const termList = computed(() =>
  terms.value.length
    ? [{ id: "", name: t("admin.places.all_terms") }, ...terms.value.map(({ id, name }) => ({ id, name }))]
    : [],
);
watch([stageId, termId], () => (page.value = 1));

// Coursebooks belong to a subject; the others are read on their own.
const kind = ref<"all" | "source" | "reading">("all");
watch(kind, () => (page.value = 1));
const isKind = (item: PlanItem) => kind.value === "all" || (item.bookId ? "reading" : "source") === kind.value;

// Where the plan uses a book: to read, or as the source of a subject.
const usesOf = (book: Book) => items.value.filter((item) => item.bookId === book.id || item.sourceId === book.id);
const useText = (item: PlanItem) =>
  item.bookId ? t("admin.books.to_read") : t("admin.books.source_of", { subject: item.title });
function usesText(book: Book) {
  const uses = usesOf(book);
  const here = uses.filter((item) => isHere(item.nodeId) && isKind(item));
  return (here.length ? here : uses).map(useText).join("، ") || t("admin.books.unused");
}

// A search looks in every stage.
const found = computed(() => {
  const asked = text.value.trim();
  return (data.value ?? []).filter((book) => {
    if (asked) return `${book.title} ${book.author ?? ""}`.includes(asked);
    const uses = usesOf(book);
    if (!stageId.value && kind.value === "all") return true;
    return stageId.value === NONE ? !uses.length : uses.some((item) => isHere(item.nodeId) && isKind(item));
  });
});
const columns = computed(() => [
  { key: "title", label: t("admin.books.one"), width: "36%" },
  { key: "use", label: t("admin.books.use"), width: "26%" },
  { key: "field", label: t("admin.plan.field"), width: "15%" },
  { key: "pages", label: t("admin.books.pages"), width: "10%", wide: true },
  { key: "file", label: t("admin.file") },
  { key: "go", width: "62px" },
]);
const dialog = reactive({ open: false, row: null as Book | null, removing: false });
const form = reactive({
  title: "",
  author: "",
  field: "quran",
  pageCount: null as number | null,
  filePath: null as string | null,
  place: "",
  use: "reading" as "reading" | "source",
  subjectId: "",
});
// Subjects of the chosen place that have no source yet.
const subjects = computed(() =>
  items.value
    .filter((item) => item.nodeId === form.place && item.subjectId && !item.sourceId)
    .map((item) => ({ value: item.subjectId!, label: item.title })),
);
watch(
  () => form.place,
  () => (form.subjectId = ""),
);

function open(row: Book | null) {
  Object.assign(form, {
    title: row?.title ?? "",
    author: row?.author ?? "",
    field: row?.field ?? "quran",
    pageCount: row?.pageCount ?? null,
    filePath: null,
    place: row ? "" : (holders.value.find((node) => stageId.value !== NONE && isHere(node.id))?.id ?? ""),
    use: kind.value === "source" ? "source" : "reading",
    subjectId: "",
  });
  Object.assign(dialog, { open: true, row, removing: false });
}

// Put the book in its term, or make it the source of a subject there.
function putInPlan(bookId: string) {
  if (form.use === "source") return api.patch(`/admin/subjects/${form.subjectId}`, { bookId });
  return api.post(`/admin/programs/${auth.program!.id}/nodes/${form.place}/items`, { bookId });
}

// The old file stays when no new one was chosen.
async function save() {
  const { filePath, place, use, subjectId, ...rest } = form;
  const body = { ...rest, title: form.title.trim(), pageCount: form.pageCount || null, ...(filePath && { filePath }) };
  const row = dialog.row;
  let made = "";
  const done = await run(async () => {
    if (row) await api.patch(`/admin/books/${row.id}`, body);
    else made = (await api.post<{ id: string }>("/admin/books", body)).id;
    if (place) await putInPlan(row?.id ?? made);
    return true;
  }, t("common.saved"));
  if (done || made) await Promise.all([refresh(), plan.refresh()]);
  // The book was made but not placed: the next save edits it.
  if (!done) return void (dialog.row = data.value?.find((book) => book.id === made) ?? row);
  dialog.open = false;
  if (place) plan.show(place);
}

async function remove() {
  if (!dialog.removing) return void (dialog.removing = true);
  if (!(await run(() => api.delete(`/admin/books/${dialog.row!.id}`), t("admin.deleted")))) return;
  dialog.open = false;
  await refresh();
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.books.title')" :text="$t('admin.books.text')">
      <AdminProgramSelect />
      <UiButton size="md" icon="plus" @click="open(null)">{{ $t("admin.books.new") }}</UiButton>
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading || !plan.data.value" class="h-[600px] rounded-2xl" />
    <template v-else>
      <AdminTermFilter v-model:stage="stageId" v-model:term="termId" :stages="tabs" :terms="termList" />
      <AdminCard flush>
        <div class="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3.5 md:px-[25px]">
          <UiInput v-model="text" small icon="search" class="md:w-[300px]" :placeholder="$t('admin.find')" />
          <AdminSegment
            v-model="kind"
            :label="$t('admin.books.use')"
            :disabled="stageId === NONE"
            :options="[
              { value: 'all', label: $t('admin.books.all') },
              { value: 'source', label: $t('admin.books.sources') },
              { value: 'reading', label: $t('section.reading') },
            ]"
          />
        </div>
        <AdminTable :columns="columns" :rows="found.slice((page - 1) * LIMIT, page * LIMIT)" opens @open="open">
          <template #title="{ row }">
            <b class="block truncate font-semibold leading-6">{{ row.title }}</b>
            <span class="block truncate text-[12.5px] leading-5 text-mut">{{ row.author }}</span>
          </template>
          <template #use="{ row }">
            <span class="line-clamp-2 text-[13.5px] leading-5">{{ usesText(row) }}</span>
          </template>
          <template #field="{ row }">
            <span class="flex items-center gap-2.5">
              <UiStar :size="14" :color="fieldColor(row.field)" />
              {{ row.field ? $t(`admin.field.${row.field}`) : "—" }}
            </span>
          </template>
          <template #pages="{ row }">{{ row.pageCount ? num(row.pageCount) : "—" }}</template>
          <template #file="{ row }">
            <UiChip small :tone="row.hasFile ? 'ok' : 'off'">
              {{ $t(row.hasFile ? "admin.books.has_file" : "admin.books.no_file") }}
            </UiChip>
          </template>
          <template #go><Icon name="lucide:pencil" class="ms-auto !block text-[18px] text-acc" /></template>
          <template #phone="{ row }">
            <div class="flex items-center gap-3">
              <UiStar :size="14" :color="fieldColor(row.field)" />
              <div class="min-w-0 flex-1">
                <b class="block truncate text-[15px] font-semibold leading-6">{{ row.title }}</b>
                <span class="block truncate text-[13px] leading-5 text-mut">{{ usesText(row) }}</span>
              </div>
              <UiChip small :tone="row.hasFile ? 'ok' : 'off'">
                {{ $t(row.hasFile ? "admin.books.has_file" : "admin.books.no_file") }}
              </UiChip>
            </div>
          </template>
        </AdminTable>
        <UiEmpty v-if="!found.length" icon="book-open" :text="$t('admin.nothing_found')" />
        <AdminPager v-model="page" :limit="LIMIT" :total="found.length" />
      </AdminCard>
    </template>
    <UiDialog v-model="dialog.open" :title="$t(dialog.row ? 'admin.books.edit' : 'admin.books.new')">
      <form class="space-y-4" @submit.prevent="save">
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
        <div v-if="dialog.row && usesOf(dialog.row).length" class="rounded-[10px] bg-wash px-3.5 py-3 text-[14px]">
          <b class="font-semibold">{{ $t("admin.plan.place") }}</b>
          <NuxtLink
            v-for="item in usesOf(dialog.row)"
            :key="item.id"
            :to="`/admin/plan?item=${item.id}`"
            class="mt-1 block leading-6 text-acc hover:underline"
          >
            {{ nameOf(item.nodeId) }}: {{ useText(item) }}
          </NuxtLink>
        </div>
        <template v-else>
          <UiSelect
            v-model="form.place"
            small
            icon="layers"
            :label="$t('admin.books.where')"
            :options="[
              ...(dialog.row || !form.place ? [{ value: '', label: $t('admin.choose') }] : []),
              ...holders.map((node) => ({ value: node.id, label: nameOf(node.id) })),
            ]"
          />
          <template v-if="form.place">
            <AdminSegment
              v-model="form.use"
              wide
              :label="$t('admin.books.use')"
              :options="[
                { value: 'reading', label: $t('admin.books.to_read') },
                { value: 'source', label: $t('admin.books.source') },
              ]"
            />
            <UiSelect
              v-if="form.use === 'source'"
              v-model="form.subjectId"
              small
              icon="book-open"
              :label="$t('admin.books.subject')"
              :help="subjects.length ? undefined : $t('admin.books.no_subject')"
              :options="[{ value: '', label: $t('admin.choose') }, ...subjects]"
            />
          </template>
        </template>
        <AdminUpload v-model="form.filePath" :label="$t(dialog.row?.hasFile ? 'admin.books.new_file' : 'admin.pdf')" />
        <div class="flex flex-wrap gap-2">
          <UiButton
            type="submit"
            size="form"
            class="flex-1"
            :disabled="(!dialog.row && !form.place) || (!!form.place && form.use === 'source' && !form.subjectId)"
            :loading="busy"
          >
            {{ $t("common.save") }}
          </UiButton>
          <UiButton size="form" variant="plain" class="flex-1" @click="dialog.open = false">
            {{ $t("admin.cancel") }}
          </UiButton>
          <UiButton v-if="dialog.row" size="form" variant="danger" :disabled="busy" @click="remove">
            {{ $t(dialog.removing ? "admin.delete_sure" : "admin.delete") }}
          </UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
