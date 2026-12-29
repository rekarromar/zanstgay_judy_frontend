<script setup lang="ts">
import type { SubjectOption, Teacher, PreviewSection, PlanNode } from "~~/shared/types/admin";
import type { RecordingForm } from "~/utils/recording";

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("guide.title") });
const auth = useAdminAuthStore();
const api = useApi();
const route = useRoute();
const { run, busy } = useAction();
const { data, error, loading, refresh, nodes, items, holders, nameOf } = usePlanPlaces();
const { data: library } = useLoad<SubjectOption[]>("/admin/subjects");
const { data: books } = useLoad<Array<{ id: string; title: string }>>("/admin/books");
const { data: teachers } = useLoad<Teacher[]>("/admin/teachers");
const base = `/admin/programs/${auth.program?.id}`;
const history = usePlanHistory();
const chosen = ref(String(route.query.part ?? history.value[auth.programId] ?? ""));
const location = computed(() => holders.value.find((row) => row.id === chosen.value) ?? holders.value[0]);
const back = computed(() => (location.value ? `/admin/plan?part=${location.value.id}` : "/admin/plan"));
const levels = computed(() => data.value?.levels ?? []);
const step = ref(1);
const area = ref<HTMLElement>();
const kind = ref<"new" | "subject">("new");
const existing = ref("");
const options = computed(() => {
  const taken = new Set(items.value.filter((row) => row.nodeId === location.value?.id).map((row) => row.subjectId));
  return (library.value ?? []).filter((row) => row.status === "published" && !taken.has(row.id));
});
const shared = computed(() =>
  kind.value === "subject" ? options.value.find((row) => row.id === existing.value) : undefined,
);
const form = reactive({
  title: "",
  field: "quran",
  teacherId: "",
  bookId: "",
  icon: null as string | null,
  description: "",
  isRequired: true,
});
const section = ref(t("guide.first"));
let lessonKey = 0;
const newLesson = (): RecordingForm & { key: number } => ({ ...recordingForm(), key: ++lessonKey });
const lessons = ref([newLesson()]);
const entered = computed(() =>
  lessons.value.filter((row) => row.title.trim() || row.video.trim() || row.description.trim()),
);
const invalid = computed(() =>
  entered.value.find((row) => !row.title.trim() || videoProblem(row) || (row.reading && !row.minutes)),
);
const group = ref("");
const notify = ref(true);
const placements = computed(() => auth.groups.filter((row) => row.status !== "finished"));
const selectedGroup = computed(() => placements.value.find((row) => row.id === group.value));
const canOpen = computed(
  () => entered.value.length > 0 && entered.value.every((row) => row.video.trim() && !videoProblem(row) && row.minutes),
);
const leaving = ref(false);
const nextPart = ref<PlanNode | null>(null);
const naming = ref(false);
const partName = ref("");
const advanced = ref(false);
const defaultForm = JSON.stringify(form);
useUnsaved(
  () =>
    !leaving.value &&
    (JSON.stringify(form) !== defaultForm ||
      !!entered.value.length ||
      !!partName.value.trim() ||
      section.value !== t("guide.first")),
);
const previewSubject = computed(() => ({
  ...form,
  title: form.title.trim(),
  teacher: teachers.value?.find((row) => row.id === form.teacherId)?.name,
  book: books.value?.find((row) => row.id === form.bookId)?.title,
}));
const previewSections = computed<PreviewSection[]>(() =>
  entered.value.length
    ? [
        {
          title: section.value.trim() || t("guide.first"),
          rows: entered.value.map((row, i) => ({ ...recordingBody(row), id: String(i), type: "lesson" })),
        },
      ]
    : [],
);
const valid = computed(() =>
  step.value === 1
    ? !!location.value
    : kind.value === "subject"
      ? !!shared.value
      : !!form.title.trim() && (step.value === 2 || !invalid.value),
);
watch(canOpen, (value) => {
  if (!value) group.value = "";
});
function go(value: number) {
  step.value = value;
  nextTick(() => {
    area.value?.focus({ preventScroll: true });
    area.value?.scrollIntoView({ block: "start" });
  });
}
function preparePart(parent: PlanNode | null) {
  nextPart.value = parent;
  partName.value = "";
  naming.value = true;
}
const level = computed(
  () => levels.value.find((row) => row.depth === (nextPart.value?.depth ?? 0) + 1)?.name ?? t("admin.programs.stage"),
);
const child = computed(() =>
  location.value && !items.value.some((row) => row.nodeId === location.value!.id)
    ? levels.value.find((row) => row.depth === location.value!.depth + 1)
    : null,
);
async function createPart() {
  if (!partName.value.trim()) return;
  const made = await run(
    () =>
      api.post<{ id: string }>(base + "/nodes", { name: partName.value.trim(), parentId: nextPart.value?.id ?? null }),
    t("common.saved"),
  );
  if (!made) return;
  naming.value = false;
  partName.value = "";
  chosen.value = made.id;
  await refresh();
}
function advance() {
  if (!valid.value || busy.value) return;
  if (kind.value === "subject" && step.value === 2) return save("published");
  if (step.value === 4) return save("published");
  go(step.value + 1);
}
async function save(status: "published" | "draft") {
  if (!location.value || busy.value) return;
  const path = base + "/nodes/" + location.value.id;
  let itemId = "";
  if (kind.value === "subject") {
    if (!shared.value) return;
    const linked = await run(
      () => api.post<{ id: string }>(path + "/items", { subjectId: shared.value!.id }),
      t("guide.savedReuse"),
    );
    if (!linked) return;
    itemId = linked.id;
  } else {
    if (!form.title.trim() || invalid.value) return;
    const { teacherId, bookId, isRequired, ...details } = form;
    const target = status === "published" && canOpen.value ? selectedGroup.value : undefined;
    const made = await run(
      () =>
        api.post<{ itemId: string }>(path + "/subject-setup", {
          subject: {
            ...details,
            title: form.title.trim(),
            teacherIds: teacherId ? [teacherId] : [],
            bookId: bookId || null,
          },
          sectionTitle: section.value.trim() || t("guide.first"),
          lessons: entered.value.map(recordingBody),
          status,
          isRequired,
          cohortId: target?.id,
          notify: !!target && notify.value,
        }),
      target
        ? t("guide.savedOpen", { group: target.name })
        : t(status === "draft" ? "guide.savedDraft" : "guide.savedPublished"),
    );
    if (!made) return;
    itemId = made.itemId;
    if (target) auth.choose(target.id);
  }
  leaving.value = true;
  history.value[auth.programId] = location.value.id;
  await navigateTo(`/admin/plan?item=${itemId}`, { replace: true });
}
</script>

<template>
  <div class="mx-auto max-w-[900px]">
    <AdminHead :title="t('guide.title')" :text="t('guide.intro')" :back="back" :back-text="t('admin.menu.plan')" />
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-80 rounded-2xl" />
    <AdminCard v-else>
      <ol ref="area" tabindex="-1" class="grid scroll-mt-24 grid-cols-4 gap-2 border-b border-line pb-5 outline-none">
        <li v-for="n in 4" :key="n" :aria-current="step === n ? 'step' : undefined">
          <button
            type="button"
            :disabled="n >= step || busy"
            @click="go(n)"
            class="flex w-full flex-col items-center gap-1.5 text-[13px] font-semibold disabled:!cursor-default sm:flex-row sm:text-[15px]"
            :class="step < n ? 'text-mut' : 'text-acc'"
          >
            <span
              class="grid size-8 shrink-0 place-items-center rounded-full"
              :class="step === n ? 'bg-pri text-white' : step > n ? 'bg-greenbg text-green' : 'bg-sand'"
            >
              <Icon v-if="step > n" name="lucide:check" />
              <template v-else>{{ num(n) }}</template>
            </span>
            {{ t(`guide.step${n}`) }}
          </button>
        </li>
      </ol>
      <div v-if="step > 1" class="mt-4 flex flex-wrap items-center gap-2 text-[14px] text-mut">
        <Icon name="lucide:map-pin" />
        {{ auth.program?.title }} · {{ nameOf(location?.id ?? "") }}
        <b v-if="step > 2" class="text-ink">· {{ form.title }}</b>
      </div>
      <form class="mt-5" @submit.prevent="advance">
        <div v-if="step === 1" class="space-y-4">
          <h2 class="text-[20px] font-bold">{{ t("guide.place") }}</h2>
          <p v-if="!nodes.length" class="text-[15px] text-mut">{{ t("desk.firstStage") }}</p>
          <UiSelect
            v-if="holders.length"
            :model-value="location?.id"
            small
            icon="layers"
            :label="t('admin.plan.place')"
            :options="holders.map((row) => ({ value: row.id, label: nameOf(row.id) }))"
            @update:model-value="chosen = $event ?? ''"
          />
          <p v-if="child && location?.depth === 1" class="rounded-xl bg-wash p-3 text-[14px] text-acc">
            {{ t("guide.stageOnly") }}
          </p>
          <div class="flex flex-wrap gap-2">
            <UiButton size="md" variant="plain" icon="plus" @click="preparePart(null)">
              {{ t("admin.plan.add_level", { level: levels[0]?.name ?? t("admin.programs.stage") }) }}
            </UiButton>
            <UiButton v-if="location && child" size="md" variant="plain" icon="plus" @click="preparePart(location)">
              {{ t("admin.plan.add_level", { level: child.name }) }}
            </UiButton>
            <UiButton
              v-else-if="location?.parentId"
              size="md"
              variant="plain"
              icon="plus"
              @click="preparePart(nodes.find((row) => row.id === location?.parentId) ?? null)"
            >
              {{ t("admin.plan.add_level", { level: levels.find((row) => row.depth === location?.depth)?.name }) }}
            </UiButton>
          </div>
        </div>
        <div v-else-if="step === 2" class="space-y-5">
          <AdminSegment
            v-if="options.length"
            v-model="kind"
            wide
            :label="t('admin.subject')"
            :options="(['new', 'subject'] as const).map((value) => ({ value, label: t(`admin.plan.kind.${value}`) }))"
          />
          <template v-if="kind === 'new'">
            <div class="grid gap-4 sm:grid-cols-2">
              <UiInput
                v-model="form.title"
                small
                required
                icon="book-open"
                :label="t('admin.plan.subject_name')"
                :maxlength="200"
              />
              <UiSelect
                v-model="form.field"
                small
                icon="layers"
                :label="t('admin.plan.field')"
                :options="FIELD_IDS.map((value) => ({ value, label: t(`admin.field.${value}`) }))"
              />
              <UiSelect
                v-model="form.teacherId"
                small
                icon="user"
                :label="t('admin.plan.teacher')"
                :options="[
                  { value: '', label: t('guide.optional') },
                  ...(teachers ?? []).map((row) => ({ value: row.id, label: row.name })),
                ]"
              />
              <UiSelect
                v-model="form.bookId"
                small
                icon="book"
                :label="t('admin.books.source')"
                :options="[
                  { value: '', label: t('guide.noSource') },
                  ...(books ?? []).map((row) => ({ value: row.id, label: row.title })),
                ]"
              />
              <AdminIconPicker v-model="form.icon" :subject="form" />
            </div>
            <button
              type="button"
              class="flex items-center gap-1 text-[15px] font-semibold text-acc"
              :aria-expanded="advanced"
              @click="advanced = !advanced"
            >
              {{ t("guide.advanced") }}
              <Icon :name="advanced ? 'lucide:chevron-up' : 'lucide:chevron-down'" />
            </button>
            <div v-if="advanced" class="space-y-3">
              <UiInput v-model="form.description" small :rows="3" :maxlength="2000" :label="t('admin.plan.about')" />
              <label class="flex items-center gap-3 text-[15px]">
                <UiSwitch v-model="form.isRequired" small :label="t('admin.plan.required')" />
                {{ t("admin.plan.required") }}
              </label>
            </div>
          </template>
          <AdminSubjectPicker v-else v-model="existing" :rows="options" />
        </div>
        <div v-else-if="step === 3" class="space-y-4">
          <UiInput
            v-model="section"
            small
            icon="layers"
            :maxlength="200"
            :label="t('admin.plan.section_name')"
            :placeholder="t('guide.first')"
          />
          <div v-for="(row, i) in lessons" :key="row.key" class="rounded-2xl border border-line p-4">
            <div class="mb-3 flex items-center justify-between">
              <h3 class="font-bold">{{ t("study.lesson_number", { number: num(i + 1) }) }}</h3>
              <button
                type="button"
                class="flex min-h-10 items-center gap-2 text-[14px] text-clay"
                @click="lessons.splice(i, 1)"
              >
                <Icon name="lucide:trash-2" />
                {{ t("admin.delete") }}
              </button>
            </div>
            <AdminRecordingFields :form="row" optional />
          </div>
          <UiButton v-if="lessons.length < 50" size="md" variant="plain" icon="plus" @click="lessons.push(newLesson())">
            {{ t("guide.more") }}
          </UiButton>
          <p v-if="!entered.length" class="text-[14px] text-mut">{{ t("hub.later") }}</p>
          <p v-if="invalid && !invalid.title.trim()" class="text-[14px] text-clay" role="alert">
            {{ t("guide.lessonTitle") }}
          </p>
        </div>
        <div v-else class="grid items-start gap-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <AdminSubjectPreview :subject="previewSubject" :sections="previewSections" />
          <div class="space-y-4 rounded-2xl border border-line p-4 text-[15px]">
            <h2 class="text-[18px] font-bold">{{ t("guide.audience") }}</h2>
            <p class="text-mut">{{ t("guide.publishHelp") }}</p>
            <p v-if="auth.program?.delivery !== 'cohort'" class="rounded-xl bg-goldbg p-3 text-gold">
              {{ t("guide.openHelp") }}
            </p>
            <template v-if="auth.program?.delivery !== 'open'">
              <p v-if="!canOpen" class="text-gold">{{ t("guide.noRelease") }}</p>
              <UiSelect
                v-else-if="placements.length"
                v-model="group"
                small
                icon="users"
                :label="t('admin.group')"
                :options="[
                  { value: '', label: t('guide.none') },
                  ...placements.map((row) => ({ value: row.id, label: row.name })),
                ]"
              />
              <p v-else>{{ t("desk.firstGroup") }}</p>
              <template v-if="selectedGroup && canOpen">
                <p class="rounded-xl bg-greenbg p-3 text-green">
                  {{ t("guide.readyFor", { count: num(entered.length), group: selectedGroup.name }) }}
                </p>
                <label class="flex items-center gap-2">
                  <UiSwitch v-model="notify" small :label="t('guide.notify')" />
                  {{ t("guide.notify") }}
                </label>
              </template>
            </template>
          </div>
        </div>
        <footer class="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-5">
          <UiButton
            type="submit"
            size="form"
            :loading="busy"
            :disabled="!valid"
            :icon-end="step === 4 || (step === 2 && kind === 'subject') ? 'check' : 'chevron-left'"
            class="max-sm:w-full"
          >
            {{
              step === 4
                ? t(selectedGroup && canOpen ? "guide.publishOpen" : "admin.publish")
                : step === 2 && kind === "subject"
                  ? t("guide.use")
                  : t("desk.next")
            }}
          </UiButton>
          <UiButton
            v-if="step > 1 && kind === 'new'"
            size="form"
            variant="plain"
            :disabled="busy || !form.title.trim() || !!invalid"
            @click="save('draft')"
          >
            {{ t("guide.saveDraft") }}
          </UiButton>
          <UiButton v-if="step > 1" size="md" variant="wash" class="ms-auto" :disabled="busy" @click="go(step - 1)">
            {{ t("desk.back") }}
          </UiButton>
          <UiButton v-else size="md" class="ms-auto" variant="plain" :to="back">{{ t("admin.cancel") }}</UiButton>
        </footer>
        <p v-if="step > 1 && kind === 'new'" class="mt-2 text-[13px] text-mut">{{ t("guide.draftHelp") }}</p>
      </form>
    </AdminCard>
    <UiDialog v-model="naming" :title="t('admin.plan.new_node', { level })" :text="nextPart?.name">
      <form class="space-y-4" @submit.prevent="createPart">
        <UiInput v-model="partName" small required :label="t('guide.newPart', { level })" :maxlength="200" />
        <UiButton type="submit" size="form" :loading="busy" :disabled="!partName.trim()">
          {{ t("admin.create") }}
        </UiButton>
      </form>
    </UiDialog>
  </div>
</template>
