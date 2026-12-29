<script setup lang="ts">
type Status = "draft" | "published" | "hidden" | "archived";
interface Program {
  id: string;
  slug: string;
  title: string;
  status: Status;
  delivery: "open" | "cohort" | "both";
  isPrimary: boolean;
  sequential: boolean;
  supportContact: string | null;
  stages: number;
  subjects: number;
  lessons: number;
  books: number;
  groups: number;
  members: number;
}
interface Level {
  name: string;
  pluralName: string;
}

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.programs.title") });
const auth = useAdminAuthStore();
const route = useRoute();
const api = useApi();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<Program[]>("/admin/programs");
const TONES = { draft: "off", published: "ok", hidden: "gold", archived: "off" } as const;
const DELIVERIES = ["cohort", "open", "both"] as const;
const STATUSES = ["draft", "published", "hidden", "archived"] as const;
// The numbers of a program, and the page that manages each.
const NUMBERS = [
  { key: "stages", to: "/admin/plan", icon: "layers" },
  { key: "subjects", to: "/admin/plan", icon: "book-open" },
  { key: "lessons", to: "/admin/lessons", icon: "play" },
  { key: "books", to: "/admin/books", icon: "book" },
  { key: "groups", to: "/admin/groups", icon: "users" },
  { key: "members", to: "/admin/members", icon: "user" },
] as const;

const adding = ref(false);
const fresh = reactive({ title: "", slug: "", delivery: "cohort" as Program["delivery"] });
const editing = ref<Program | null>(null);
const editOpen = ref(false);
const form = reactive({
  title: "",
  delivery: "cohort" as Program["delivery"],
  status: "draft" as Status,
  sequential: true,
  supportContact: "",
});
const levels = ref<Level[]>([]);
const initial = ref("");
const primary = ref<Program | null>(null);
const address = ref("");
const primaryOpen = computed({
  get: () => !!primary.value,
  set: (on: boolean) => {
    if (!on) primary.value = null;
  },
});
const removing = ref<Program | null>(null);
// Only an empty program can be deleted, and never the one of the home page.
const canDelete = (row: Program) => auth.can("owner") && !row.isPrimary && NUMBERS.every((number) => !row[number.key]);
const snapshot = () => JSON.stringify([form, levels.value]);
const editDialog = useGuardedDialog(editOpen, () => snapshot() !== initial.value, busy);
const addDialog = useGuardedDialog(
  adding,
  () => !!fresh.title.trim() || !!fresh.slug.trim() || fresh.delivery !== "cohort",
  busy,
);
const slug = computed(
  () =>
    fresh.slug.trim().toLowerCase() ||
    fresh.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 60)
      .replace(/^-+|-+$/g, "") ||
    address.value,
);
const validSlug = computed(() => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug.value));
watch(
  [data, () => route.query.new, () => route.query.edit],
  async ([rows, create, id]) => {
    if (!rows || (!create && !id)) return;
    const row = rows.find((entry) => entry.id === id);
    await navigateTo({ query: {} }, { replace: true });
    if (create && auth.can("owner")) startAdding();
    else if (row) await edit(row);
  },
  { immediate: true },
);

// Open a page of the panel for this program.
function visit(row: Program, to: string) {
  auth.chooseProgram(row.id);
  return navigateTo(to);
}

// What is still missing before learners can study.
function nextStep(row: Program) {
  if (!row.stages) return { text: t("admin.programs.step.plan"), to: "/admin/plan" };
  if (!row.subjects && !row.books) return { text: t("desk.firstSubject"), to: "/admin/add-subject" };
  if (row.subjects && !row.lessons) return { text: t("guide.blank"), to: "/admin/lessons?new=1" };
  if (!row.groups && row.delivery !== "open") return { text: t("admin.programs.step.group"), to: "/admin/groups/new" };
  if (row.status === "draft") return { text: t("admin.programs.step.publish"), to: "" };
  return null;
}

function startAdding() {
  Object.assign(fresh, { title: "", slug: "", delivery: "cohort" });
  address.value = "p-" + Date.now().toString(36);
  adding.value = true;
}

// A new program starts with stages and terms, and opens its plan.
async function add() {
  if (!validSlug.value || !fresh.title.trim()) return;
  const made = await run(
    () =>
      api.post<{ id: string }>("/admin/programs", {
        title: fresh.title.trim(),
        slug: slug.value,
        delivery: fresh.delivery,
        levels: [
          { name: t("admin.programs.stage"), pluralName: t("admin.programs.stages") },
          { name: t("admin.programs.term"), pluralName: t("admin.programs.terms") },
        ],
      }),
    t("common.saved"),
  );
  if (!made) return;
  adding.value = false;
  await auth.refresh();
  auth.chooseProgram(made.id);
  await navigateTo("/admin/plan");
}

async function edit(row: Program) {
  const plan = await run(() => api.get<{ levels: Level[] }>(`/admin/programs/${row.id}/nodes`));
  if (!plan) return;
  levels.value = plan.levels.map(({ name, pluralName }) => ({ name, pluralName }));
  Object.assign(form, {
    title: row.title,
    delivery: row.delivery,
    status: row.status,
    sequential: row.sequential,
    supportContact: row.supportContact ?? "",
  });
  editing.value = row;
  initial.value = snapshot();
  editOpen.value = true;
}

async function save() {
  const path = `/admin/programs/${editing.value!.id}`;
  if (!form.title.trim() || levels.value.some((row) => !row.name.trim())) return;
  if (
    editing.value?.status !== form.status &&
    !window.confirm(t("manage.programChange", { name: form.title, status: t(`admin.programs.status.${form.status}`) }))
  )
    return;
  const saved = await run(
    () =>
      api.patch(path, {
        ...form,
        title: form.title.trim(),
        supportContact: form.supportContact.trim() || null,
        levels: levels.value.map((row) => ({
          name: row.name.trim(),
          pluralName: row.pluralName.trim() || row.name.trim(),
        })),
      }),
    t("common.saved"),
  );
  if (!saved) return;
  editOpen.value = false;
  await Promise.all([refresh(), auth.refresh()]);
}

async function setPrimary() {
  const row = primary.value;
  if (!row) return;
  if (await run(() => api.put(`/admin/programs/${row.id}/primary`), t("common.saved"))) {
    primary.value = null;
    await Promise.all([refresh(), auth.refresh()]);
  }
}

async function remove() {
  const row = removing.value;
  if (!row || !(await run(() => api.delete(`/admin/programs/${row.id}`), t("admin.deleted")))) return;
  removing.value = null;
  await Promise.all([refresh(), auth.refresh()]);
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.programs.title')" :text="$t('admin.programs.text')">
      <UiButton v-if="auth.can('owner')" size="md" icon="plus" @click="startAdding">
        {{ $t("admin.programs.new") }}
      </UiButton>
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[300px] rounded-2xl" />
    <div v-else class="space-y-4 md:space-y-6">
      <AdminCard
        v-for="row in data"
        :key="row.id"
        :title="row.title"
        :text="$t(`admin.programs.delivery.${row.delivery}`)"
      >
        <template #side>
          <span class="flex flex-wrap justify-end gap-2 self-start">
            <UiChip v-if="row.isPrimary" small tone="info">{{ $t("admin.programs.primary") }}</UiChip>
            <UiChip small :tone="TONES[row.status]">{{ $t(`admin.programs.status.${row.status}`) }}</UiChip>
          </span>
        </template>
        <div class="mt-5 grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
          <button
            v-for="number in NUMBERS"
            :key="number.key"
            type="button"
            class="rounded-xl border border-line px-4 py-3 text-start transition hover:border-acc hover:bg-wash"
            @click="visit(row, number.to)"
          >
            <span class="flex items-center gap-2 text-[14px] text-mut">
              <Icon :name="`lucide:${number.icon}`" class="text-[17px] text-acc" />
              {{ $t(`admin.programs.number.${number.key}`) }}
            </span>
            <b class="mt-1 block text-[24px] font-bold leading-9">{{ num(row[number.key]) }}</b>
          </button>
        </div>
        <button
          v-if="nextStep(row)"
          type="button"
          class="mt-4 flex w-full items-center gap-3 rounded-xl bg-goldbg px-4 py-3 text-start text-[15px] font-semibold text-gold"
          @click="nextStep(row)!.to ? visit(row, nextStep(row)!.to) : edit(row)"
        >
          <Icon name="lucide:lightbulb" class="shrink-0 text-[20px]" />
          <span class="flex-1">{{ nextStep(row)!.text }}</span>
          <Icon name="lucide:chevron-left" class="text-[19px]" />
        </button>
        <div class="mt-4 flex flex-wrap gap-2">
          <UiButton size="md" icon="book-open" @click="visit(row, '/admin/plan')">{{ $t("admin.menu.plan") }}</UiButton>
          <UiButton size="md" variant="plain" icon="settings" :disabled="busy" @click="edit(row)">
            {{ $t("admin.settings") }}
          </UiButton>
          <UiButton
            v-if="!row.isPrimary && row.status === 'published' && auth.can('owner')"
            size="md"
            variant="plain"
            icon="globe"
            :disabled="busy"
            @click="primary = row"
          >
            {{ $t("admin.programs.make_primary") }}
          </UiButton>
          <UiButton
            v-if="canDelete(row)"
            size="md"
            variant="danger"
            icon="trash-2"
            class="md:ms-auto"
            :disabled="busy"
            @click="removing = row"
          >
            {{ $t("admin.delete") }}
          </UiButton>
        </div>
      </AdminCard>
    </div>

    <UiDialog v-model="addDialog" :title="$t('admin.programs.new')" :text="$t('admin.programs.new_text')">
      <form class="space-y-4" @submit.prevent="add">
        <UiInput v-model="fresh.title" small required icon="book-open" :maxlength="200" :label="$t('admin.name')" />
        <UiInput
          v-model="fresh.slug"
          small
          ltr
          :placeholder="slug"
          :error="validSlug ? null : t('admin.programs.slug_help')"
          icon="link"
          :maxlength="60"
          :label="$t('admin.programs.slug')"
          :help="t('manage.address', { slug })"
        />
        <UiField small :label="$t('admin.programs.study')">
          <AdminSegment
            v-model="fresh.delivery"
            wide
            :options="DELIVERIES.map((value) => ({ value, label: $t(`admin.programs.delivery.${value}`) }))"
          />
        </UiField>
        <div class="grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" :disabled="!fresh.title.trim() || !validSlug" :loading="busy">
            {{ $t("admin.create") }}
          </UiButton>
          <UiButton size="form" variant="plain" @click="addDialog = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>

    <UiDialog
      v-model="primaryOpen"
      :title="t('admin.programs.make_primary')"
      :text="t('manage.makePrimary', { name: primary?.title })"
    >
      <div class="flex gap-2">
        <UiButton size="form" :loading="busy" @click="setPrimary">{{ t("admin.programs.make_primary") }}</UiButton>
        <UiButton size="form" variant="plain" :disabled="busy" @click="primary = null">
          {{ t("admin.cancel") }}
        </UiButton>
      </div>
    </UiDialog>
    <AdminConfirm
      :model-value="!!removing"
      :title="t('admin.delete_title', { name: removing?.title })"
      :text="t('admin.programs.delete_text')"
      :action="t('admin.delete')"
      :busy="busy"
      @update:model-value="!busy && (removing = null)"
      @confirm="remove"
    />
    <UiDialog v-model="editDialog" :title="editing?.title ?? ''">
      <form class="space-y-4" @submit.prevent="save">
        <UiInput v-model="form.title" small required icon="book-open" :maxlength="200" :label="$t('admin.name')" />
        <UiSelect
          v-model="form.status"
          small
          icon="eye"
          :disabled="editing?.isPrimary"
          :label="$t('admin.state')"
          :help="$t(editing?.isPrimary ? 'admin.programs.primary_help' : `admin.programs.status_help.${form.status}`)"
          :options="STATUSES.map((value) => ({ value, label: $t(`admin.programs.status.${value}`) }))"
        />
        <UiSelect
          v-model="form.delivery"
          small
          icon="users"
          :label="$t('admin.programs.study')"
          :options="DELIVERIES.map((value) => ({ value, label: $t(`admin.programs.delivery.${value}`) }))"
        />
        <UiInput
          v-model="form.supportContact"
          small
          icon="mail"
          :maxlength="200"
          :label="$t('admin.programs.support')"
        />
        <p class="flex items-center justify-between text-[14px] font-semibold">
          {{ $t("admin.programs.sequential") }}
          <UiSwitch v-model="form.sequential" small :label="$t('admin.programs.sequential')" />
        </p>
        <fieldset class="min-w-0">
          <legend class="mb-1.5 text-[14px] font-semibold">{{ $t("admin.programs.levels") }}</legend>
          <div v-for="(level, i) in levels" :key="i" class="mb-2 flex items-center gap-2">
            <UiInput
              v-model="level.name"
              small
              required
              class="flex-1"
              :maxlength="60"
              :placeholder="$t('admin.programs.stage')"
            />
            <UiInput
              v-model="level.pluralName"
              small
              class="flex-1"
              :maxlength="60"
              :placeholder="$t('admin.programs.stages')"
            />
            <button
              v-if="levels.length > 1"
              type="button"
              class="grid size-8 place-items-center text-mut hover:text-clay"
              :aria-label="$t('admin.delete')"
              @click="levels.splice(i, 1)"
            >
              <Icon name="lucide:x" class="text-[17px]" />
            </button>
          </div>
          <button
            v-if="levels.length < 6"
            type="button"
            class="text-[14px] font-semibold text-acc hover:underline"
            @click="levels.push({ name: '', pluralName: '' })"
          >
            {{ $t("admin.add") }}
          </button>
        </fieldset>
        <p v-if="editing && auth.can('owner') && !canDelete(editing)" class="text-[14px] text-mut">
          {{ $t("admin.programs.delete_help") }}
        </p>
        <div class="grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" :loading="busy">{{ $t("common.save") }}</UiButton>
          <UiButton size="form" variant="plain" @click="editDialog = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
