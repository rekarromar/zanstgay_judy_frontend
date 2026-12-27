<!-- <AdminTeacherSubjects :teacher="teacher" :teachers="all" @done="refresh()" /> → choose the subjects a teacher gives, by stage and term -->
<script setup lang="ts">
import type { Teacher } from "~~/shared/types/admin";

const { teacher, teachers } = defineProps<{ teacher: Teacher; teachers: Teacher[] }>();
const emit = defineEmits<{ done: [] }>();
const { t } = useI18n();
const auth = useAdminAuthStore();
const api = useApi();
const { run, busy } = useAction();
const plan = usePlanPlaces();
const { stages, terms, items, holders, stageId, termId, nameOf, isHere } = plan;
const picked = ref(new Set<string>());
const own = computed(() => teacher.subjects.map((subject) => subject.id));
watch(own, (ids) => (picked.value = new Set(ids)), { immediate: true });
const changed = computed(
  () => picked.value.size !== own.value.length || own.value.some((subjectId) => !picked.value.has(subjectId)),
);

// Subjects of each term that is shown.
const groups = computed(() =>
  holders.value
    .filter((node) => isHere(node.id))
    .map((node) => ({
      id: node.id,
      name: nameOf(node.id),
      subjects: items.value.filter((item) => item.nodeId === node.id && item.subjectId),
    }))
    .filter((group) => group.subjects.length),
);
// Who gives this subject now, when it is somebody else.
const otherOf = (subjectId: string) =>
  teachers.find((row) => row.id !== teacher.id && row.subjects.some((subject) => subject.id === subjectId))?.name;

function set(subjectId: string, on?: boolean) {
  const next = new Set(picked.value);
  if (on) next.add(subjectId);
  else next.delete(subjectId);
  picked.value = next;
}

async function save() {
  const body = { programId: auth.program!.id, subjectIds: [...picked.value] };
  if (await run(() => api.put(`/admin/teachers/${teacher.id}/subjects`, body), t("common.saved"))) emit("done");
}
</script>

<template>
  <AdminCard :title="$t('admin.teachers.subjects')" :text="$t('admin.teachers.subjects_text')">
    <template #side>
      <UiButton size="md" :disabled="!changed" :loading="busy" @click="save">{{ $t("common.save") }}</UiButton>
    </template>
    <AdminPlanSelects v-model:stage="stageId" v-model:term="termId" class="mt-4" :stages="stages" :terms="terms" />
    <UiSkeleton v-if="!plan.data.value" class="mt-5 h-[300px] rounded-2xl" />
    <section v-for="group in groups" :key="group.id" class="mt-5">
      <h3 class="mb-2 text-[14px] font-semibold text-mut">{{ group.name }}</h3>
      <div class="grid gap-2 md:grid-cols-2">
        <label
          v-for="item in group.subjects"
          :key="item.id"
          class="flex min-h-[58px] cursor-pointer items-center gap-3 rounded-xl border px-3 py-2"
          :class="picked.has(item.subjectId!) ? 'border-pri bg-wash' : 'border-line hover:bg-wash/50'"
        >
          <AdminCheck
            :model-value="picked.has(item.subjectId!)"
            :label="item.title"
            @update:model-value="set(item.subjectId!, $event)"
          />
          <UiSubjectIcon size="small" :subject="item" />
          <span class="min-w-0">
            <b class="block text-[15px] font-semibold leading-6">{{ item.title }}</b>
            <span v-if="otherOf(item.subjectId!)" class="block text-[13px] leading-5 text-mut">
              {{ $t("admin.teachers.now", { name: otherOf(item.subjectId!) }) }}
            </span>
          </span>
        </label>
      </div>
    </section>
    <UiEmpty v-if="plan.data.value && !groups.length" icon="book-open" :text="$t('admin.nothing_found')" />
  </AdminCard>
</template>
