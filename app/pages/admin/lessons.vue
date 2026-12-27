<script setup lang="ts">
import type { PlanItem, PlanLesson } from "~~/shared/types/admin";

interface Lesson extends PlanLesson {
  sectionId: string;
  subjectId: string;
  number: number;
}
interface Section {
  id: string;
  subjectId: string;
  title: string;
}

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.lessons") });
const auth = useAdminAuthStore();
const LIMIT = 20;
const page = ref(1);
const text = ref("");
const subjectId = ref("");
const video = ref<"all" | "none">("all");
const { data, error, loading, refresh } = useLoad<{ sections: Section[]; lessons: Lesson[] }>(() =>
  auth.program ? `/admin/programs/${auth.program.id}/lessons` : null,
);
const plan = usePlanPlaces();
const { stages, terms, items, stageId, termId, nameOf, isHere } = plan;

// Subjects of the chosen stage and term, in the order of the plan.
const subjects = computed(() => items.value.filter((item) => item.subjectId && isHere(item.nodeId)));
watch([subjects, () => auth.program?.id], () => {
  if (!subjects.value.some((item) => item.subjectId === subjectId.value)) subjectId.value = "";
});
watch([stageId, termId, subjectId, text, video], () => (page.value = 1));
watch(
  () => auth.program?.id,
  () => (stageId.value = ""),
);

const places = computed(() => new Map(subjects.value.map((item) => [item.subjectId!, item])));
const found = computed(() => {
  const query = text.value.trim();
  const order = [...places.value.keys()];
  return (data.value?.lessons ?? [])
    .filter(
      (row) =>
        places.value.has(row.subjectId) &&
        (!subjectId.value || row.subjectId === subjectId.value) &&
        (video.value === "all" || !row.videoId) &&
        row.title.includes(query),
    )
    .sort((a, b) => order.indexOf(a.subjectId) - order.indexOf(b.subjectId) || a.number - b.number);
});
const itemOf = (row: Lesson): PlanItem => places.value.get(row.subjectId)!;
// Where a new lesson can go: sections of the shown subjects.
const sections = computed(() =>
  subjects.value
    .filter((item) => !subjectId.value || item.subjectId === subjectId.value)
    .flatMap((item) =>
      (data.value?.sections ?? [])
        .filter((section) => section.subjectId === item.subjectId)
        .map((section) => ({ value: section.id, label: `${item.title}، ${section.title}` })),
    ),
);
const dialog = reactive({ open: false, row: null as Lesson | null });
const open = (row: Lesson | null) => Object.assign(dialog, { open: true, row });

// Videos saved without a length: learners cannot finish them.
const broken = computed(() => (data.value?.lessons ?? []).filter((row) => row.videoId && !row.durationSeconds));
const api = useApi();
const toast = useToast();
const fixing = ref(false);
async function fixLengths() {
  fixing.value = true;
  for (const row of broken.value) {
    const durationSeconds = await detectYouTubeDuration(row.videoId!);
    if (durationSeconds)
      await api.patch(`/admin/lessons/${row.id}`, { durationSeconds }).catch((problem) => toast.fail(problem));
  }
  await refresh();
  fixing.value = false;
  if (!broken.value.length) toast.ok(t("common.saved"));
}

const columns = computed(() => [
  { key: "title", label: t("admin.plan.lesson"), width: "40%" },
  { key: "subject", label: t("admin.subject"), width: "25%" },
  { key: "term", label: t("admin.term"), width: "20%" },
  { key: "time", label: t("admin.time") },
  { key: "go", width: "62px" },
]);
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.lessons')" :text="$t('admin.lessons.text')">
      <AdminProgramSelect />
      <UiButton size="md" icon="plus" :disabled="!sections.length" @click="open(null)">
        {{ $t("admin.plan.new_lesson") }}
      </UiButton>
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading || !plan.data.value" class="h-[660px] rounded-2xl" />
    <div
      v-if="broken.length"
      class="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-goldbg px-5 py-3.5 text-[15px] font-semibold text-gold"
    >
      <Icon name="lucide:circle-alert" class="text-[20px]" />
      <span class="min-w-[240px] flex-1">{{ $t("admin.lessons.broken", { count: num(broken.length) }) }}</span>
      <UiButton size="sm" :loading="fixing" @click="fixLengths">{{ $t("admin.lessons.fix") }}</UiButton>
    </div>
    <AdminCard v-if="data && plan.data.value" flush>
      <div class="flex flex-wrap items-center gap-2.5 border-b border-line px-4 py-3.5 md:px-[25px]">
        <AdminPlanSelects v-model:stage="stageId" v-model:term="termId" :stages="stages" :terms="terms" />
        <UiSelect
          v-model="subjectId"
          small
          class="w-full md:w-[230px]"
          :aria-label="$t('admin.subject')"
          :options="[
            { value: '', label: $t('admin.lessons.all_subjects') },
            ...[...places.values()].map((item) => ({ value: item.subjectId!, label: item.title })),
          ]"
        />
        <UiInput v-model="text" small icon="search" class="w-full md:w-[220px]" :placeholder="$t('admin.find')" />
        <AdminSegment
          v-model="video"
          :label="$t('admin.plan.video')"
          :options="[
            { value: 'all', label: $t('admin.books.all') },
            { value: 'none', label: $t('admin.lessons.no_video') },
          ]"
        />
      </div>
      <AdminTable :columns="columns" :rows="found.slice((page - 1) * LIMIT, page * LIMIT)" opens @open="open">
        <template #title="{ row }">
          <span class="flex items-center gap-3 py-2">
            <UiVideoCover :video-id="row.videoId" class="w-[84px]" />
            <span class="min-w-0">
              <b class="line-clamp-2 font-semibold leading-6">{{ row.title }}</b>
              <span class="text-[13px] text-mut">{{ $t("study.lesson_number", { number: num(row.number) }) }}</span>
            </span>
          </span>
        </template>
        <template #subject="{ row }">
          <NuxtLink
            :to="`/admin/plan?item=${itemOf(row).id}`"
            class="flex items-center gap-2.5 hover:text-acc hover:underline"
            @click.stop
          >
            <UiSubjectIcon size="small" :subject="itemOf(row)" />
            <span class="line-clamp-2">{{ itemOf(row).title }}</span>
          </NuxtLink>
        </template>
        <template #term="{ row }">
          <span class="line-clamp-2 text-[13.5px] leading-5">{{ nameOf(itemOf(row).nodeId) }}</span>
        </template>
        <template #time="{ row }">
          <template v-if="row.videoId">{{ duration(row.durationSeconds) }}</template>
          <UiChip v-else small tone="clay">{{ $t("admin.plan.no_video") }}</UiChip>
        </template>
        <template #go><Icon name="lucide:pencil" class="ms-auto !block text-[18px] text-acc" /></template>
        <template #phone="{ row }">
          <div class="flex items-center gap-3">
            <UiVideoCover :video-id="row.videoId" class="w-[84px]" />
            <div class="min-w-0 flex-1">
              <b class="line-clamp-2 text-[15px] font-semibold leading-6">{{ row.title }}</b>
              <span class="block truncate text-[13px] leading-5 text-mut">
                {{ itemOf(row).title }}، {{ $t("study.lesson_number", { number: num(row.number) }) }}
              </span>
            </div>
          </div>
        </template>
      </AdminTable>
      <UiEmpty v-if="!found.length" icon="play" :text="$t('admin.nothing_found')" />
      <AdminPager v-model="page" :limit="LIMIT" :total="found.length" />
    </AdminCard>
    <AdminPlanLessonDialog
      v-model="dialog.open"
      :lesson="dialog.row"
      :section-id="dialog.row?.sectionId ?? sections[0]?.value ?? ''"
      :sections="dialog.row ? undefined : sections"
      @done="refresh()"
    />
  </div>
</template>
