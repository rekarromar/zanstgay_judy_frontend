<!-- <AdminPlanSubject :item="item" :program-id="id" @done="refresh()" /> → information of a subject with its sections, lessons and quizzes -->
<script setup lang="ts">
import type { PlanItem, PlanLesson } from "~~/shared/types/admin";

interface Quiz {
  id: string;
  lessonId: string | null;
  title: string;
  questionCount: number;
  drawMode: "pick" | "random";
  chosen: number;
}
interface Section {
  id: string;
  title: string;
  status: string;
  lessons: PlanLesson[];
  quizzes: Quiz[];
  resources: Array<{ id: string; kind: "file" | "note"; title: string }>;
}
interface Subject {
  id: string;
  title: string;
  description: string | null;
  field: string;
  icon: string | null;
  bookId: string | null;
  status: "draft" | "published" | "archived";
  finalId: string | null;
  teacherIds: string[];
  watchPercent: number;
  sections: Section[];
}

const { item, programId } = defineProps<{ item: PlanItem; programId: string }>();
const emit = defineEmits<{ done: [chosen?: string] }>();
const { t } = useI18n();
const api = useApi();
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
const adding = ref<Section | null>(null);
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
watch(data, (row) => row && Object.assign(form, read(row)), { immediate: true });
const changed = computed(() => !!data.value && JSON.stringify(form) !== JSON.stringify(read(data.value)));
const itemPath = computed(() => `/admin/programs/${programId}/nodes/${item.nodeId}/items/${item.id}`);
const current = computed(() => data.value?.sections.find((row) => row.id === section.id) ?? null);

async function patch(body: Record<string, unknown>) {
  if (!(await run(() => api.patch(`/admin/subjects/${item.subjectId}`, body), t("common.saved")))) return;
  await refresh();
  emit("done");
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
  if (made) await refresh();
}

async function addQuiz(row: Section) {
  const made = await run(() =>
    api.post<{ id: string }>("/admin/exams", {
      kind: "section_quiz",
      sectionId: row.id,
      title: t("admin.plan.quiz_of", { name: row.title }),
    }),
  );
  if (made) await navigateTo(`/admin/exams/${made.id}`);
}

async function remove() {
  const final = removing.value === "final";
  if (
    !(await run(() => api.delete(final ? `/admin/exams/${data.value!.finalId}` : itemPath.value), t("admin.deleted")))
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

const quizText = (quiz: Quiz) =>
  quiz.chosen || quiz.drawMode === "random"
    ? t("admin.questions_count", { count: num(quiz.drawMode === "random" ? quiz.questionCount : quiz.chosen) })
    : t("admin.releases.no_question");
</script>

<template>
  <UiLoadError v-if="error" :error="error" @retry="refresh()" />
  <div v-else-if="loading || !data" class="space-y-4">
    <UiSkeleton class="h-[296px] rounded-2xl" />
    <UiSkeleton class="h-[212px] rounded-2xl" />
  </div>
  <div v-else class="space-y-4">
    <AdminCard :title="$t('admin.plan.info')">
      <template #side>
        <UiButton v-if="changed" size="sm" :loading="busy" @click="save">{{ $t("common.save") }}</UiButton>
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
        <span class="flex items-center gap-3">
          <UiSwitch
            :model-value="!!data.finalId"
            small
            :disabled="busy"
            :label="$t('admin.plan.has_final')"
            @update:model-value="setFinal($event!)"
          />
          {{ $t("admin.plan.has_final") }}
        </span>
        <button
          v-if="!more"
          type="button"
          class="font-semibold text-acc hover:underline max-md:self-start md:ms-auto"
          @click="more = true"
        >
          {{ $t("admin.menu.more") }}
        </button>
      </div>
      <div v-if="more" class="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
        <UiButton
          v-if="data.finalId"
          size="sm"
          variant="plain"
          icon="clipboard-check"
          :to="`/admin/exams/${data.finalId}`"
        >
          {{ $t("admin.plan.final") }}
        </UiButton>
        <UiButton size="sm" variant="plain" @click="patch({ status: data.status === 'draft' ? 'published' : 'draft' })">
          {{ $t(data.status === "draft" ? "admin.publish" : "admin.make_draft") }}
        </UiButton>
        <UiButton size="sm" variant="danger" class="md:ms-auto" @click="removing = 'item'">
          {{ $t("admin.plan.take_out") }}
        </UiButton>
      </div>
    </AdminCard>

    <div class="space-y-4">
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
          <button
            type="button"
            class="grid size-8 place-items-center text-acc md:hidden"
            :aria-label="$t('admin.add')"
            @click="adding = row"
          >
            <Icon name="lucide:plus" class="text-[20px]" />
          </button>
          <UiButton
            size="sm"
            variant="plain"
            icon="plus"
            class="max-md:hidden"
            @click="Object.assign(lesson, { open: true, row: null, sectionId: row.id })"
          >
            {{ $t("admin.plan.lesson") }}
          </UiButton>
          <UiButton size="sm" variant="plain" icon="plus" class="max-md:hidden" :disabled="busy" @click="addQuiz(row)">
            {{ $t("admin.plan.quiz") }}
          </UiButton>
        </header>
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
                <span class="text-mut">
                  {{
                    one.videoId
                      ? $t("admin.plan.video_time", { time: duration(one.durationSeconds) })
                      : $t("admin.plan.no_video")
                  }}
                </span>
              </span>
              <Icon name="lucide:pencil" class="ms-2 shrink-0 text-[18px] text-acc" />
            </button>
          </div>
          <NuxtLink
            v-for="quiz in row.quizzes"
            :key="quiz.id"
            :to="`/admin/exams/${quiz.id}`"
            class="flex min-h-[50px] items-center gap-2.5 border-t border-line px-4 py-2 ps-[43px] hover:bg-wash/50 md:px-[25px] md:ps-[52px]"
          >
            <Icon
              name="lucide:clipboard-check"
              class="shrink-0 text-[19px]"
              :class="quiz.chosen || quiz.drawMode === 'random' ? 'text-acc' : 'text-clay'"
            />
            <span class="flex min-w-0 flex-1 md:items-center max-md:flex-col">
              <b class="min-w-0 flex-1 font-semibold">{{ quiz.title }}</b>
              <span :class="quiz.chosen || quiz.drawMode === 'random' ? 'text-mut' : 'text-clay'">
                {{ quizText(quiz) }}
              </span>
            </span>
            <Icon name="lucide:pencil" class="ms-2 shrink-0 text-[18px] text-acc" />
          </NuxtLink>
        </div>
      </section>
    </div>
    <div class="flex justify-center">
      <UiButton size="md" variant="plain" icon="plus" @click="Object.assign(section, { open: true, id: '' })">
        {{ $t("admin.plan.new_section") }}
      </UiButton>
    </div>

    <AdminPlanBookDialog
      v-model="addingBook"
      :title="$t('admin.books.new_source')"
      :text="$t('admin.books.source_of', { subject: data.title })"
      @chosen="setBook"
    />
    <UiDialog :model-value="!!adding" :title="adding?.title ?? ''" @update:model-value="adding = null">
      <div v-if="adding" class="grid grid-cols-2 gap-2">
        <UiButton
          size="form"
          variant="plain"
          icon="play"
          @click="
            Object.assign(lesson, { open: true, row: null, sectionId: adding.id });
            adding = null;
          "
        >
          {{ $t("admin.plan.lesson") }}
        </UiButton>
        <UiButton size="form" variant="plain" icon="clipboard-check" :disabled="busy" @click="addQuiz(adding)">
          {{ $t("admin.plan.quiz") }}
        </UiButton>
      </div>
    </UiDialog>
    <AdminPlanLessonDialog
      v-model="lesson.open"
      :lesson="lesson.row"
      :section-id="lesson.sectionId"
      @done="refresh()"
    />
    <AdminPlanSectionDialog v-model="section.open" :section="current" :subject-id="data.id" @done="refresh()" />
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
