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

// Open a page of the panel for this program.
function visit(row: Program, to: string) {
  auth.chooseProgram(row.id);
  return navigateTo(to);
}

// What is still missing before learners can study.
function nextStep(row: Program) {
  if (!row.stages) return { text: t("admin.programs.step.plan"), to: "/admin/plan" };
  if (!row.groups && row.delivery !== "open") return { text: t("admin.programs.step.group"), to: "/admin/groups" };
  if (row.status === "draft") return { text: t("admin.programs.step.publish"), to: "" };
  return null;
}

function startAdding() {
  Object.assign(fresh, { title: "", slug: "", delivery: "cohort" });
  adding.value = true;
}

// A new program starts with stages and terms, and opens its plan.
async function add() {
  const made = await run(async () => {
    const row = await api.post<{ id: string }>("/admin/programs", {
      title: fresh.title.trim(),
      slug: fresh.slug.trim().toLowerCase(),
      delivery: fresh.delivery,
    });
    await api.put(`/admin/programs/${row.id}/levels`, {
      levels: [
        { name: t("admin.programs.stage"), pluralName: t("admin.programs.stages") },
        { name: t("admin.programs.term"), pluralName: t("admin.programs.terms") },
      ],
    });
    return row;
  }, t("common.saved"));
  if (!made) return refresh();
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
  editOpen.value = true;
}

async function save() {
  const path = `/admin/programs/${editing.value!.id}`;
  const saved = await run(async () => {
    await api.patch(path, { ...form, title: form.title.trim(), supportContact: form.supportContact.trim() || null });
    await api.put(`${path}/levels`, {
      levels: levels.value.map((level) => ({
        name: level.name.trim(),
        pluralName: level.pluralName.trim() || level.name.trim(),
      })),
    });
    return true;
  }, t("common.saved"));
  if (!saved) return;
  editOpen.value = false;
  await Promise.all([refresh(), auth.refresh()]);
}

async function setPrimary(row: Program) {
  if (await run(() => api.put(`/admin/programs/${row.id}/primary`), t("common.saved")))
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
            @click="setPrimary(row)"
          >
            {{ $t("admin.programs.make_primary") }}
          </UiButton>
        </div>
      </AdminCard>
    </div>

    <UiDialog v-model="adding" :title="$t('admin.programs.new')" :text="$t('admin.programs.new_text')">
      <form class="space-y-4" @submit.prevent="add">
        <UiInput v-model="fresh.title" small required icon="book-open" :maxlength="200" :label="$t('admin.name')" />
        <UiInput
          v-model="fresh.slug"
          small
          ltr
          required
          icon="link"
          :maxlength="60"
          :label="$t('admin.programs.slug')"
          :help="$t('admin.programs.slug_help')"
        />
        <UiField small :label="$t('admin.programs.study')">
          <AdminSegment
            v-model="fresh.delivery"
            wide
            :options="DELIVERIES.map((value) => ({ value, label: $t(`admin.programs.delivery.${value}`) }))"
          />
        </UiField>
        <div class="grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" :loading="busy">{{ $t("admin.create") }}</UiButton>
          <UiButton size="form" variant="plain" @click="adding = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>

    <UiDialog v-model="editOpen" :title="editing?.title ?? ''">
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
        <div class="grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" :loading="busy">{{ $t("common.save") }}</UiButton>
          <UiButton size="form" variant="plain" @click="editOpen = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
