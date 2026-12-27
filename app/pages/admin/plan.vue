<script setup lang="ts">
import type { PlanItem, PlanNode } from "~~/shared/types/admin";

type Kind = "subject" | "reading";
interface Named {
  id: string;
  title: string;
}
interface Plan {
  levels: Array<{ name: string; depth: number }>;
  nodes: PlanNode[];
  items: PlanItem[];
}

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.plan") });
const auth = useAdminAuthStore();
const api = useApi();
const route = useRoute();
const { run, busy } = useAction();
const programId = computed(() => auth.program?.id ?? "");
const { data, error, loading, refresh } = useLoad<Plan>(() =>
  programId.value ? `/admin/programs/${programId.value}/nodes` : null,
);
const { data: subjects, refresh: refreshSubjects } = useLoad<Named[]>("/admin/subjects");
const { data: books, refresh: refreshBooks } = useLoad<Named[]>("/admin/books");

// The address keeps the place: ?part= term, ?tab= section, ?item= open card, ?edit= open stage or term.
const asked = (key: string) => String(route.query[key] ?? "");
const go = (query: Record<string, string>) => navigateTo({ query });
const nodes = computed(() => data.value?.nodes ?? []);
const items = computed(() => data.value?.items ?? []);
const nodeOf = (id: string | null) => nodes.value.find((node) => node.id === id);
const childrenOf = (id: string | null) =>
  nodes.value.filter((node) => node.parentId === id).sort((a, b) => a.order - b.order);
const item = computed(() => items.value.find((row) => row.id === asked("item")));
const editing = computed(() => nodeOf(asked("edit")));

// From the stage down to the part that holds subjects; the first child is taken when none was asked.
const path = computed(() => {
  const list: PlanNode[] = [];
  let up = nodeOf(item.value?.nodeId ?? asked("part")) ?? childrenOf(null)[0];
  while (up) {
    list.unshift(up);
    up = nodeOf(up.parentId);
  }
  let down = childrenOf(list.at(-1)?.id ?? null)[0];
  while (down) {
    list.push(down);
    down = childrenOf(down.id)[0];
  }
  return list;
});
const place = computed(() => path.value.at(-1));
const here = computed(() =>
  items.value.filter((row) => row.nodeId === place.value?.id).sort((a, b) => a.order - b.order),
);
const sections = computed(() => sectionsOf(here.value));
const levelAt = (depth: number) => data.value?.levels.find((level) => level.depth === depth)?.name ?? "";
// One row for each level, and one more where the next level can start.
const levels = computed(() => {
  const list = path.value.map((node) => ({
    level: levelAt(node.depth),
    parentId: node.parentId,
    chosen: node.id,
    parts: childrenOf(node.parentId),
  }));
  const next = levelAt((place.value?.depth ?? 0) + 1);
  if (next && !here.value.length) list.push({ level: next, parentId: place.value?.id ?? null, chosen: "", parts: [] });
  return list;
});

const tab = computed({
  get: (): Kind => ((item.value?.type ?? asked("tab")) === "reading" ? "reading" : "subject"),
  set: (kind) => go({ part: place.value?.id ?? "", tab: kind }),
});
const shown = computed(() => sections.value.find((section) => section.kind === tab.value)?.items ?? []);
const back = () => go({ part: place.value?.id ?? "", tab: tab.value });
// What goes inside the edited part: the next level, or nothing when it holds subjects.
const childLevel = computed(() =>
  editing.value && !items.value.some((row) => row.nodeId === editing.value!.id) ? levelAt(editing.value.depth + 1) : "",
);

const adding = reactive({
  open: false,
  type: "subject" as "node" | Kind,
  parentId: null as string | null,
  kind: "new" as "new" | "subject",
  name: "",
  field: "quran",
  id: "",
});
const addingPart = computed({
  get: () => adding.open && adding.type !== "reading",
  set: (open) => (adding.open = open),
});
const addingBook = computed({
  get: () => adding.open && adding.type === "reading",
  set: (open) => (adding.open = open),
});
const taken = computed(() => new Set(here.value.map((row) => row.subjectId ?? row.bookId)));
const choices = (rows?: Named[] | null) =>
  (rows ?? []).filter((row) => !taken.value.has(row.id)).map((row) => ({ value: row.id, label: row.title }));

function add(type: "node" | Kind, parentId = place.value?.id ?? null) {
  Object.assign(adding, { open: true, type, parentId, kind: "new", name: "", id: "" });
}

const itemsPath = () => `/admin/programs/${programId.value}/nodes/${adding.parentId}/items`;

async function save() {
  const made = await run(async () => {
    if (adding.type === "node")
      return api.post<{ id: string }>(`/admin/programs/${programId.value}/nodes`, {
        name: adding.name.trim(),
        parentId: adding.parentId,
      });
    const subjectId =
      adding.kind === "new"
        ? (await api.post<{ id: string }>("/admin/subjects", { title: adding.name.trim(), field: adding.field })).id
        : adding.id;
    return api.post<{ id: string }>(itemsPath(), { subjectId });
  }, t("common.saved"));
  if (!made) return;
  adding.open = false;
  await Promise.all([refresh(), refreshSubjects()]);
  await go(adding.type === "node" ? { part: made.id } : { item: made.id });
}

async function addBook(bookId: string) {
  const made = await run(() => api.post<{ id: string }>(itemsPath(), { bookId }));
  await Promise.all([refresh(), refreshBooks()]);
  if (made) await go({ item: made.id });
}

async function sort(type: "node" | "item", ids: string[]) {
  await run(() => api.put(`/admin/programs/${programId.value}/layout`, { type, ids }));
  await refresh();
}

// The order is saved for the whole term, learning first.
const sortItems = (ids: string[]) =>
  sort(
    "item",
    sections.value.flatMap((section) => (section.kind === tab.value ? ids : section.items.map((row) => row.id))),
  );

// `next` is given when the open card or part was removed.
async function done(next?: string) {
  if (next !== undefined) await go({ part: next, tab: tab.value });
  await refresh();
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.plan')" :text="$t('admin.plan.text')"><AdminProgramSelect /></AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading || !data" class="h-[660px] rounded-2xl" />

    <template v-else-if="item || editing">
      <button
        type="button"
        class="mb-4 flex min-h-[44px] items-center gap-1 text-[15px] font-semibold text-acc hover:underline"
        @click="back"
      >
        <Icon name="lucide:chevron-right" class="text-[19px]" />
        {{ path.map((node) => node.name).join("، ") }}
      </button>
      <AdminPlanSubject v-if="item?.subjectId" :key="item.id" :item="item" :program-id="programId" @done="done" />
      <AdminPlanReading v-else-if="item" :key="item.id" :item="item" :program-id="programId" @done="done" />
      <AdminPlanNodeForm
        v-else-if="editing"
        :key="editing.id"
        :node="editing"
        :program-id="programId"
        :child-level="childLevel"
        @done="done"
      />
    </template>

    <template v-else>
      <AdminCard class="space-y-3">
        <AdminPlanParts
          v-for="row in levels"
          :key="row.level"
          :model-value="row.chosen"
          :parts="row.parts"
          :level="row.level"
          @update:model-value="go({ part: $event!, tab })"
          @add="add('node', row.parentId)"
          @edit="go({ part: place?.id ?? '', tab, edit: $event })"
          @sort="sort('node', $event)"
        />
      </AdminCard>
      <template v-if="place">
        <AdminTabs
          v-model="tab"
          class="!mb-5 mt-6"
          :tabs="
            sections.map((section) => ({
              value: section.kind,
              label: $t(`section.${section.kind}`),
              count: section.items.length,
            }))
          "
        />
        <p class="mb-4 text-[14.5px] text-mut">{{ $t(`admin.plan.tab_text.${tab}`) }}</p>
        <AdminPlanGrid
          :key="`${place.id}${tab}`"
          class="page-in"
          :items="shown"
          :kind="tab"
          @open="go({ item: $event })"
          @add="add(tab)"
          @sort="sortItems"
        />
      </template>
      <p v-else class="py-10 text-center text-[15px] text-mut">{{ $t("admin.plan.empty") }}</p>
    </template>

    <UiDialog
      v-model="addingPart"
      :title="
        adding.type === 'subject'
          ? $t('admin.plan.new_subject')
          : $t('admin.plan.new_node', { level: levelAt((nodeOf(adding.parentId)?.depth ?? 0) + 1) })
      "
      :text="adding.parentId ? $t('admin.in', { name: nodeOf(adding.parentId)?.name }) : undefined"
    >
      <form class="space-y-4" @submit.prevent="save">
        <AdminSegment
          v-if="adding.type === 'subject' && choices(subjects).length"
          v-model="adding.kind"
          wide
          :options="(['new', 'subject'] as const).map((value) => ({ value, label: $t(`admin.plan.kind.${value}`) }))"
        />
        <UiSelect
          v-if="adding.type === 'subject' && adding.kind === 'subject'"
          v-model="adding.id"
          small
          icon="book-open"
          :label="$t('admin.plan.kind.subject')"
          :options="[{ value: '', label: $t('admin.choose') }, ...choices(subjects)]"
        />
        <template v-else>
          <UiInput v-model="adding.name" small required icon="book-open" :maxlength="200" :label="$t('admin.name')" />
          <UiSelect
            v-if="adding.type === 'subject'"
            v-model="adding.field"
            small
            icon="layers"
            :label="$t('admin.plan.field')"
            :options="FIELD_IDS.map((value) => ({ value, label: $t(`admin.field.${value}`) }))"
          />
        </template>
        <div class="grid grid-cols-2 gap-2">
          <UiButton
            type="submit"
            size="form"
            :disabled="adding.type === 'subject' && adding.kind === 'subject' && !adding.id"
            :loading="busy"
          >
            {{ $t("admin.add") }}
          </UiButton>
          <UiButton size="form" variant="plain" @click="adding.open = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
    <AdminPlanBookDialog
      v-model="addingBook"
      :title="$t('admin.plan.new_book')"
      :text="place ? $t('admin.in', { name: place.name }) : undefined"
      :choices="choices(books)"
      @chosen="addBook"
    />
  </div>
</template>
