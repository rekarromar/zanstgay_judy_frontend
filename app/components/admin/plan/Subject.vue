<!-- <AdminPlanSubject :item="item" :program-id="id" @done="refresh()" /> → information of a subject with its sections, lessons and quizzes -->
<script setup lang="ts">
import type { PlanExam, PlanItem, PlanLesson, PlanSection, PreviewSection } from "~~/shared/types/admin";

interface Subject {
  id: string;
  title: string;
  description: string | null;
  field: string;
  icon: string | null;
  bookId: string | null;
  status: "draft" | "published" | "archived";
  final: PlanExam | null;
  teacherIds: string[];
  watchPercent: number;
  sections: PlanSection[];
}

const { item, programId } = defineProps<{ item: PlanItem; programId: string }>();
const emit = defineEmits<{ done: [chosen?: string] }>();
const { t } = useI18n();
const api = useApi();
const route = useRoute();
const auth = useAdminAuthStore();
const preview = ref(false);
const publishing = ref(false);
const tabs = computed(() =>
  ["lessons", "quizzes", "final", "info", "progress"]
    .filter((value) => value !== "progress" || auth.program?.delivery !== "open")
    .map((value) => ({ value, label: t(`hub.${value}`) })),
);
const tab = computed({
  get: () => tabs.value.find((row) => row.value === route.query.view)?.value ?? "lessons",
  set: (view: string) => navigateTo({ query: { item: item.id, view } }, { replace: true }),
});
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<Subject>(() => `/admin/subjects/${item.subjectId}`);
const { data: books, refresh: refreshBooks } = useLoad<Array<{ id: string; title: string }>>("/admin/books");
const { data: teachers } = useLoad<Array<{ id: string; name: string }>>("/admin/teachers");
const form = reactive({
  title: "",
  bookId: "",
  field: "quran",
  icon: null as string | null,
  teacherId: "",
  description: "",
  watchPercent: 90 as number | null,
});
const more = ref(false);
const addingBook = ref(false);
const lesson = reactive({ open: false, row: null as PlanLesson | null, sectionId: "" });
const section = reactive({ open: false, id: "" });
const removing = ref<"item" | "final" | null>(null);
const read = (row: Subject) => ({
  title: row.title,
  bookId: row.bookId ?? "",
  field: row.field,
  icon: row.icon,
  teacherId: row.teacherIds[0] ?? "",
  description: row.description ?? "",
  watchPercent: row.watchPercent,
});
const reset = () => data.value && Object.assign(form, read(data.value));
watch(
  data,
  (row, old) => {
    if (row && (!old || JSON.stringify(form) === JSON.stringify(read(old)))) reset();
  },
  { immediate: true },
);
watch(tab, reset);
const changed = computed(() => !!data.value && JSON.stringify(form) !== JSON.stringify(read(data.value)));
useUnsaved(changed);
const choices = computed(() => data.value?.sections.map((row) => ({ value: row.id, label: row.title })) ?? []);
const previewRows = computed<PreviewSection[]>(() =>
  (data.value?.sections ?? []).map((row) => ({
    title: row.title,
    rows: [
      ...row.lessons.map((lesson) => ({ ...lesson, type: "lesson" as const, status: undefined })),
      ...row.quizzes.map((quiz) => ({ id: quiz.id, type: "exam" as const, title: quiz.title })),
    ],
  })),
);
const addLesson = (sectionId?: string) =>
  Object.assign(lesson, {
    open: true,
    row: null,
    sectionId: sectionId ?? (choices.value.length === 1 ? choices.value[0]!.value : ""),
  });
watch(
  [data, () => route.query.add, () => route.query.lesson],
  ([row, add, edit]) => {
    if (!row || (!add && !edit)) return;
    if (add === "lesson") addLesson();
    for (const part of row.sections) {
      const found = part.lessons.find((entry) => entry.id === edit);
      if (found) Object.assign(lesson, { open: true, row: found, sectionId: part.id });
    }
    navigateTo({ query: { item: item.id } }, { replace: true });
  },
  { immediate: true },
);
async function updated() {
  await refresh();
  emit("done");
}
const itemPath = computed(() => `/admin/programs/${programId}/nodes/${item.nodeId}/items/${item.id}`);
const current = computed(() => data.value?.sections.find((row) => row.id === section.id) ?? null);

async function patch(body: Record<string, unknown>) {
  if (!(await run(() => api.patch(`/admin/subjects/${item.subjectId}`, body), t("common.saved")))) return;
  await updated();
  if ("title" in body) reset();
  publishing.value = false;
}

// Other teachers of the subject stay as they are.
function save() {
  const { teacherId, ...rest } = form;
  return patch({
    ...rest,
    title: form.title.trim(),
    bookId: form.bookId || null,
    watchPercent: form.watchPercent || 90,
    teacherIds: [...new Set([teacherId, ...(data.value?.teacherIds.slice(1) ?? [])])].filter(Boolean),
  });
}

// A new coursebook is linked at once; the other fields wait for their own save.
async function setBook(bookId: string) {
  const typed = { ...form, bookId };
  await patch({ bookId });
  await refreshBooks();
  Object.assign(form, typed);
}

async function setRequired(isRequired: boolean) {
  if (await run(() => api.patch(itemPath.value, { isRequired }), t("common.saved"))) emit("done");
}

async function setFinal(on: boolean) {
  if (!on) return void (removing.value = "final");
  const made = await run(
    () =>
      api.post<{ id: string }>("/admin/exams", {
        kind: "subject_final",
        subjectId: item.subjectId,
        title: t("admin.plan.final"),
      }),
    t("common.saved"),
  );
  if (made) await navigateTo(`/admin/exams/${made.id}?item=${item.id}`);
}

async function addQuiz(row: PlanSection) {
  const made = await run(() =>
    api.post<{ id: string }>("/admin/exams", {
      kind: "section_quiz",
      sectionId: row.id,
      title: t("admin.plan.quiz_of", { name: row.title }),
    }),
  );
  if (made) await navigateTo(`/admin/exams/${made.id}?item=${item.id}`);
}

async function remove() {
  const final = removing.value === "final";
  if (
    !(await run(() => api.delete(final ? `/admin/exams/${data.value!.final!.id}` : itemPath.value), t("admin.deleted")))
  )
    return;
  removing.value = null;
  if (final) await refresh();
  else emit("done", item.nodeId);
}

// Order is saved when the row is dropped.
async function saveOrder(type: "section" | "lesson", rows: Array<{ id: string }>) {
  await run(() => api.put(`/admin/programs/${programId}/layout`, { type, ids: rows.map((row) => row.id) }));
  await refresh();
}
</script>

<template>
  <UiLoadError v-if="error" :error="error" @retry="refresh()" />
  <div v-else-if="loading || !data" class="space-y-4">
    <UiSkeleton class="h-[296px] rounded-2xl" />
    <UiSkeleton class="h-[212px] rounded-2xl" />
  </div>
  <div v-else class="space-y-4">
    <AdminCard>
      <div class="flex flex-wrap items-center gap-3">
        <UiSubjectIcon :subject="item" size="large" />
        <div class="min-w-0 flex-1 basis-52">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-[22px] font-bold [overflow-wrap:anywhere]">{{ data.title }}</h2>
            <UiChip v-if="data.status === 'draft'" small tone="gold">{{ t("admin.draft") }}</UiChip>
          </div>
          <p class="text-[14px] text-mut">
            {{
              [
                item.teacher || t("hub.noTeacher"),
                item.sourceTitle,
                t("admin.plan.lessons_count", { count: num(item.lessons) }),
              ]
                .filter(Boolean)
                .join(" · ")
            }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <UiButton v-if="tab === 'lessons' && data.sections.length" size="md" icon="plus" @click="addLesson()">
            {{ t("desk.newLesson") }}
          </UiButton>
          <UiButton size="md" variant="plain" icon="eye" @click="preview = true">{{ t("desk.preview") }}</UiButton>
          <UiButton
            v-if="data.status === 'published' && auth.cohort"
            size="md"
            variant="plain"
            icon="calendar"
            :to="`/admin/releases?item=${item.id}`"
          >
            {{ t("access.open") }}
          </UiButton>
          <UiButton
            v-if="data.status === 'draft'"
            size="md"
            :variant="data.sections.length ? 'main' : 'plain'"
            :disabled="changed || busy"
            @click="publishing = true"
          >
            {{ t("admin.publish") }}
          </UiButton>
        </div>
      </div>
      <p v-if="item.uses > 1" class="mt-3 rounded-xl bg-goldbg p-3 text-[14px] text-gold">
        {{ t("guide.shared", { count: num(item.uses) }) }}
      </p>
      <p v-if="data.status === 'draft'" class="mt-3 text-[14px] text-mut">{{ t("hub.draft") }}</p>
      <AdminTabs v-model="tab" class="mt-5" inside :tabs="tabs" />
    </AdminCard>

    <AdminCard v-if="tab === 'info'" :title="$t('admin.plan.info')">
      <template #side>
        <UiButton v-if="changed" size="sm" :disabled="!form.title.trim()" :loading="busy" @click="save">
          {{ $t("common.save") }}
        </UiButton>
        <UiChip v-else-if="data.status === 'draft'" small tone="off">{{ $t("admin.draft") }}</UiChip>
      </template>
      <form class="mt-2" @submit.prevent="save">
        <div class="grid gap-4 md:grid-cols-2">
          <UiInput
            v-model="form.title"
            small
            required
            icon="book-open"
            :maxlength="200"
            :label="$t('admin.plan.subject_name')"
          />
          <div>
            <UiSelect
              v-model="form.bookId"
              small
              icon="file-text"
              :label="$t('admin.books.source')"
              :options="[
                { value: '', label: '—' },
                ...(books ?? []).map((row) => ({ value: row.id, label: row.title })),
              ]"
            />
            <button
              type="button"
              class="mt-1.5 text-[13.5px] font-semibold text-acc hover:underline"
              @click="addingBook = true"
            >
              {{ $t("admin.books.new_source") }}
            </button>
          </div>
          <UiSelect
            v-model="form.field"
            small
            icon="layers"
            :label="$t('admin.plan.field')"
            :options="FIELD_IDS.map((value) => ({ value, label: $t(`admin.field.${value}`) }))"
          />
          <UiSelect
            v-model="form.teacherId"
            small
            icon="user"
            :label="$t('admin.plan.teacher')"
            :options="[
              { value: '', label: '—' },
              ...(teachers ?? []).map((row) => ({ value: row.id, label: row.name })),
            ]"
          />
          <AdminIconPicker v-model="form.icon" :subject="form" />
          <template v-if="more">
            <UiInput v-model="form.description" small icon="pencil" :maxlength="2000" :label="$t('admin.plan.about')" />
            <UiInput
              v-model="form.watchPercent"
              small
              type="number"
              icon="play"
              :max="100"
              :label="$t('admin.plan.watch')"
            />
          </template>
        </div>
      </form>
      <div v-if="changed" class="mt-4 flex flex-wrap items-center gap-3">
        <UiButton size="md" icon="check" :disabled="!form.title.trim()" :loading="busy" @click="save">
          {{ t("common.save") }}
        </UiButton>
        <UiButton size="md" variant="plain" @click="reset">{{ t("admin.cancel") }}</UiButton>
        <span class="text-[14px] text-gold">{{ t("desk.unsaved") }}</span>
      </div>
      <div class="mt-4 flex gap-x-6 gap-y-3 text-[14px] font-semibold max-md:flex-col md:items-center">
        <span class="flex items-center gap-3">
          <UiSwitch
            :model-value="item.isRequired"
            small
            :disabled="busy"
            :label="$t('admin.plan.required')"
            @update:model-value="setRequired($event!)"
          />
          {{ $t("admin.plan.required") }}
        </span>
        <button
          type="button"
          :aria-expanded="more"
          class="font-semibold text-acc hover:underline max-md:self-start md:ms-auto"
          @click="more = !more"
        >
          {{ $t(more ? "desk.less" : "guide.advanced") }}
        </button>
      </div>
      <div v-if="more" class="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
        <UiButton size="md" variant="plain" :disabled="changed" @click="publishing = true">
          {{ $t(data.status === "draft" ? "admin.publish" : "admin.make_draft") }}
        </UiButton>
        <UiButton size="sm" variant="danger" class="md:ms-auto" :disabled="changed" @click="removing = 'item'">
          {{ $t("admin.plan.take_out") }}
        </UiButton>
      </div>
    </AdminCard>

    <template v-else-if="tab === 'lessons'">
      <UiEmpty v-if="!data.sections.length" icon="video" :text="t('guide.blank')">
        <UiButton size="md" icon="plus" @click="addLesson()">{{ t("desk.newLesson") }}</UiButton>
      </UiEmpty>
      <section
        v-for="(row, i) in data.sections"
        :key="row.id"
        :data-sort="i"
        class="overflow-hidden rounded-2xl glass-card"
      >
        <header class="flex flex-wrap items-center gap-2.5 px-4 py-[13px] md:px-[25px]">
          <AdminGrip
            :index="i"
            :label="row.title"
            @move="(from, to) => (data!.sections = moved(data!.sections, from, to))"
            @drop="saveOrder('section', data.sections)"
          />
          <button
            type="button"
            class="min-w-0 flex-1 text-start text-[18px] font-bold leading-9 hover:text-acc"
            @click="Object.assign(section, { open: true, id: row.id })"
          >
            {{ row.title }}
          </button>
          <UiButton
            size="sm"
            variant="wash"
            icon="paperclip"
            :aria-label="t('hub.manageSection')"
            @click="Object.assign(section, { open: true, id: row.id })"
          >
            {{ t("hub.resources") }} ({{ num(row.resources.length) }})
          </UiButton>
          <div class="flex flex-wrap gap-2 max-sm:w-full">
            <UiButton size="sm" variant="plain" icon="plus" @click="addLesson(row.id)">
              {{ $t("admin.plan.lesson") }}
            </UiButton>
          </div>
        </header>
        <div v-if="row.resources.length" class="flex flex-wrap gap-2 border-t border-line px-4 py-2 md:px-[25px]">
          <button
            v-for="file in row.resources"
            :key="file.id"
            type="button"
            class="flex min-h-10 items-center gap-2 text-[14px] text-acc hover:underline"
            @click="Object.assign(section, { open: true, id: row.id })"
          >
            <Icon :name="file.kind === 'file' ? 'lucide:file-text' : 'lucide:notebook'" />
            {{ file.title }}
          </button>
        </div>
        <div class="text-[14px]">
          <div
            v-for="(one, j) in row.lessons"
            :key="one.id"
            :data-sort="j"
            class="flex min-h-[50px] items-center gap-2.5 border-t border-line px-4 hover:bg-wash/50 md:px-[25px]"
          >
            <AdminGrip
              :index="j"
              :label="one.title"
              @move="(from, to) => (row.lessons = moved(row.lessons, from, to))"
              @drop="saveOrder('lesson', row.lessons)"
            />
            <button
              type="button"
              class="flex min-w-0 flex-1 items-center gap-2.5 py-2 text-start"
              @click="Object.assign(lesson, { open: true, row: one, sectionId: row.id })"
            >
              <UiVideoCover :video-id="one.videoId" class="w-[84px]" />
              <span class="flex min-w-0 flex-1 md:items-center max-md:flex-col">
                <b class="min-w-0 flex-1 font-semibold">{{ one.title }}</b>
                <span class="flex flex-wrap items-center gap-2 text-[13px] text-mut">
                  <AdminLessonStatus
                    :ready="recorded(one.videoId, one.durationSeconds)"
                    :draft="data.status === 'draft'"
                  />
                  <span v-if="recorded(one.videoId, one.durationSeconds)">{{ duration(one.durationSeconds) }}</span>
                  <span v-else-if="data.status === 'draft'" class="text-clay">{{ t("hub.missing") }}</span>
                </span>
              </span>
              <Icon name="lucide:pencil" class="ms-2 shrink-0 text-[18px] text-acc" />
            </button>
          </div>
        </div>
      </section>
      <div class="flex justify-center">
        <UiButton size="md" variant="plain" icon="plus" @click="Object.assign(section, { open: true, id: '' })">
          {{ $t("admin.plan.new_section") }}
        </UiButton>
      </div>
    </template>
    <AdminPlanQuizzes
      v-else-if="tab === 'quizzes'"
      :sections="data.sections"
      :item-id="item.id"
      :subject-id="data.id"
      :busy="busy"
      @add="addQuiz"
      @lessons="tab = 'lessons'"
    />
    <AdminPlanFinal
      v-else-if="tab === 'final'"
      :exam="data.final"
      :item-id="item.id"
      :subject-id="data.id"
      :busy="busy"
      @add="setFinal(true)"
      @remove="setFinal(false)"
    />
    <UiEmpty v-else-if="data.status === 'draft'" icon="file-pen" :text="t('hub.availableAfter')" />
    <template v-else>
      <AdminNoGroup v-if="!auth.cohort" />
      <AdminPlanProgress v-else :item-id="item.id" />
    </template>

    <UiDialog v-model="preview" wide :title="t('hub.content')">
      <AdminSubjectPreview
        v-if="preview"
        :subject="{ ...item, description: data.description, book: item.sourceTitle }"
        :sections="previewRows"
      />
    </UiDialog>
    <UiDialog
      v-model="publishing"
      :title="t(data.status === 'draft' ? 'hub.publish' : 'hub.withdraw', { name: data.title })"
    >
      <div class="space-y-3 text-[15px]">
        <p>{{ t(data.status === "draft" ? "guide.publishHelp" : "hub.withdrawHelp") }}</p>
        <p v-if="data.status === 'draft' && auth.program?.delivery !== 'cohort'">{{ t("guide.openHelp") }}</p>
        <p v-if="data.status === 'draft'">{{ t("hub.reopen") }}</p>
        <p v-if="item.uses > 1" class="text-gold">{{ t("guide.shared", { count: num(item.uses) }) }}</p>
        <div class="flex gap-2">
          <UiButton
            size="form"
            :loading="busy"
            :variant="data.status === 'draft' ? 'main' : 'danger'"
            @click="patch({ status: data.status === 'draft' ? 'published' : 'draft' })"
          >
            {{ t(data.status === "draft" ? "admin.publish" : "admin.make_draft") }}
          </UiButton>
          <UiButton size="form" variant="plain" :disabled="busy" @click="publishing = false">
            {{ t("admin.cancel") }}
          </UiButton>
        </div>
      </div>
    </UiDialog>
    <AdminPlanBookDialog
      v-model="addingBook"
      :title="$t('admin.books.new_source')"
      :text="$t('admin.books.source_of', { subject: data.title })"
      @chosen="setBook"
    />
    <AdminPlanLessonDialog
      v-model="lesson.open"
      :lesson="lesson.row"
      :section-id="lesson.sectionId"
      :subject-id="data.id"
      :sections="!lesson.row && choices.length > 1 ? choices : undefined"
      :shared="item.uses"
      @done="updated"
    />
    <AdminPlanSectionDialog v-model="section.open" :section="current" :subject-id="data.id" @done="updated" />
    <AdminConfirm
      :model-value="!!removing"
      :title="$t(removing === 'final' ? 'admin.plan.remove_final' : 'admin.plan.take_out')"
      :text="
        $t(removing === 'final' ? 'admin.plan.remove_final_text' : 'admin.plan.take_out_text', { name: data.title })
      "
      :action="$t('admin.delete')"
      :busy="busy"
      @update:model-value="removing = null"
      @confirm="remove"
    />
  </div>
</template>
