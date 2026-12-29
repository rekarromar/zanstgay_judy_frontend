<!-- Common actions and the next unfinished items in this program. -->
<script setup lang="ts">
import type { PlanNode, PlanItem } from "~~/shared/types/admin";

const auth = useAdminAuthStore();
const { t } = useI18n();
const manager = computed(() => auth.can("manager"));
const { data, error, refresh } = useLoad<{
  nodes: PlanNode[];
  items: PlanItem[];
}>(() => (manager.value && auth.program ? `/admin/programs/${auth.program.id}/nodes` : null));
const subjects = computed(() => [
  ...new Map(data.value?.items.filter((row) => row.subjectId).map((row) => [row.subjectId, row])).values(),
]);
const actions = computed(() =>
  [
    { title: "admin.plan.add_subject", icon: "book-plus", to: "/admin/add-subject", show: manager.value },
    {
      title: "desk.newLesson",
      icon: "video",
      to: "/admin/lessons?new=1",
      show: manager.value && subjects.value.length,
    },
    {
      title: "admin.overview.prepare",
      icon: "calendar-days",
      to: "/admin/releases",
      show: auth.cohort && auth.cohort.status !== "finished",
    },
    { title: "desk.manage", icon: "users", to: "/admin/members", show: auth.cohort },
    {
      title: "admin.exams.new",
      icon: "clipboard-plus",
      to: "/admin/exams?new=1",
      show: manager.value && data.value?.nodes.length,
    },
  ].filter((row) => row.show),
);
const setup = computed(() => {
  if (!auth.program || !manager.value || !data.value) return;
  if (!data.value.nodes.length) return { text: "firstStage", to: "/admin/plan", action: "admin.plan.add_stage" };
  if (!subjects.value.length && !data.value.items.length)
    return { text: "firstSubject", to: "/admin/add-subject", action: "admin.plan.add_subject" };
  if (!auth.cohort && auth.program.delivery !== "open")
    return { text: "firstGroup", to: "/admin/groups/new", action: "admin.groups.new" };
  if (auth.program.status === "draft")
    return { text: "publish", to: `/admin/programs?edit=${auth.program.id}`, action: "admin.settings" };
});
const checks = computed(() => {
  const list = subjects.value;
  const draft = list.filter((row) => row.subjectStatus === "draft");
  const empty = list.filter((row) => !row.lessons && row.subjectStatus !== "draft");
  const teachers = list.filter((row) => !row.teacher);
  return [
    { key: "drafts", icon: "file-pen", count: draft.length, to: `/admin/plan?item=${draft[0]?.id}` },
    {
      key: "missing",
      icon: "video-off",
      count: list.reduce((n, row) => n + row.missing, 0),
      to: "/admin/lessons?video=none",
    },
    { key: "empty", icon: "book-open", count: empty.length, to: `/admin/plan?item=${empty[0]?.id}&add=lesson` },
    {
      key: "teachers",
      icon: "user-round-plus",
      count: teachers.length,
      to: `/admin/plan?item=${teachers[0]?.id}&view=info`,
    },
  ].filter((check) => check.count);
});
</script>

<template>
  <UiEmpty v-if="!auth.program" icon="graduation-cap" :text="t(auth.can('owner') ? 'desk.noProgram' : 'desk.noAccess')">
    <UiButton v-if="auth.can('owner')" size="md" icon="plus" to="/admin/programs?new=1">
      {{ t("admin.programs.new") }}
    </UiButton>
  </UiEmpty>
  <div v-else class="mb-5 space-y-4 md:mb-6">
    <div
      v-if="actions.length"
      role="navigation"
      :aria-label="t('desk.tasks')"
      class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,142px),1fr))] gap-2.5 md:gap-3"
    >
      <NuxtLink
        v-for="(action, i) in actions"
        :key="action.to"
        :to="action.to"
        class="flex min-h-[68px] items-center gap-2.5 rounded-2xl px-3 py-3 text-[14px] font-semibold leading-6 transition hover:-translate-y-0.5 md:min-h-[78px] md:px-4 md:text-[15px]"
        :class="i === 0 ? 'btn-main' : 'glass-card text-acc hover:bg-wash'"
      >
        <span class="grid size-9 shrink-0 place-items-center rounded-xl" :class="i === 0 ? 'bg-white/15' : 'bg-wash'">
          <Icon :name="`lucide:${action.icon}`" class="text-[21px]" />
        </span>
        {{ t(action.title) }}
      </NuxtLink>
    </div>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <div v-if="setup" class="flex flex-wrap items-center gap-3 rounded-2xl bg-goldbg p-4 text-[15px] text-gold">
      <Icon name="lucide:lightbulb" class="text-[22px]" />
      <p class="min-w-[190px] flex-1">{{ t(`desk.${setup.text}`) }}</p>
      <UiButton size="md" :to="setup.to" icon-end="chevron-left">{{ t(setup.action) }}</UiButton>
    </div>
    <section
      v-if="manager && data && subjects.length"
      class="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-line bg-card/70 px-4 py-3"
    >
      <h2 class="flex items-center gap-2 text-[15px] font-bold">
        <Icon name="lucide:list-checks" class="text-[20px] text-acc" />
        {{ t("desk.checklist") }}
      </h2>
      <p v-if="!checks.length" class="text-[14px] text-green">{{ t("desk.allGood") }}</p>
      <div v-else class="flex flex-wrap gap-2">
        <NuxtLink
          v-for="check in checks"
          :key="check.key"
          :to="check.to"
          class="flex min-h-10 items-center gap-2 rounded-xl px-3 text-[14px] font-semibold hover:underline"
          :class="check.key === 'missing' ? 'bg-claybg text-clay' : 'bg-wash text-acc'"
        >
          <Icon :name="`lucide:${check.icon}`" class="shrink-0 text-[17px]" />
          {{ t(`desk.${check.key}`, { count: num(check.count) }) }}
          <Icon name="lucide:chevron-left" class="shrink-0" />
        </NuxtLink>
      </div>
    </section>
    <p v-if="!manager && !auth.cohort" class="text-mut">{{ t("desk.noGroupTeacher") }}</p>
  </div>
</template>
