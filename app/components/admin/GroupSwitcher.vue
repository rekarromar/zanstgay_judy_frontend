<!-- The current program and, on group pages, the audience for changes. -->
<script setup lang="ts">
const auth = useAdminAuthStore();
const route = useRoute();
const pending = usePendingEdits();
const { t } = useI18n();
const { active } = useAdminMenu();
// The releases page has its own, larger group picker.
const showGroup = computed(
  () => active.value !== "releases" && (!!route.meta.group || active.value === "plan" || active.value === "lessons"),
);
const fixed = computed(() => route.path.split("/").length > 3 || route.path === "/admin/add-subject");
const global = computed(() => ["staff", "programs", "page"].includes(active.value));
const title = computed(() => (pending.value ? t("desk.switch") : undefined));

function change(event: Event, kind: "program" | "group") {
  const value = (event.target as HTMLSelectElement).value;
  if (pending.value || fixed.value) return;
  if (kind === "program") {
    auth.chooseProgram(value);
    if (route.meta.role && !auth.can(route.meta.role)) return navigateTo("/admin");
  } else auth.choose(value);
  if (Object.keys(route.query).length && (kind === "program" || active.value !== "plan"))
    return navigateTo({ path: route.path, query: {} }, { replace: true });
}
</script>

<template>
  <div v-if="auth.program && !global" class="flex min-w-0 flex-1 gap-2" :aria-label="$t('desk.scope')" role="group">
    <label class="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-wash px-3 md:max-w-64" :title="title">
      <Icon name="lucide:graduation-cap" class="shrink-0 text-[18px] text-acc max-sm:hidden" />
      <span class="sr-only">{{ $t("admin.programs.one") }}</span>
      <select
        v-if="auth.context.programs.length > 1 && !fixed"
        :value="auth.program.id"
        :disabled="!!pending"
        class="min-h-11 min-w-0 flex-1 truncate bg-transparent text-[14px] font-semibold"
        @change="change($event, 'program')"
      >
        <option v-for="row in auth.context.programs" :key="row.id" :value="row.id" class="bg-card">
          {{ row.title }}
        </option>
      </select>
      <b v-else class="truncate py-2 text-[14px] font-semibold" :title="auth.program.title">{{ auth.program.title }}</b>
    </label>
    <label
      v-if="showGroup && auth.cohort"
      class="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-sand px-3 md:max-w-60"
      :title="title"
    >
      <Icon name="lucide:users" class="shrink-0 text-[17px] text-gold max-sm:hidden" />
      <span class="sr-only">{{ $t("admin.group") }}</span>
      <select
        v-if="auth.groups.length > 1 && !fixed"
        :value="auth.cohortId"
        :disabled="!!pending"
        class="min-h-11 min-w-0 flex-1 truncate bg-transparent text-[14px] font-semibold"
        @change="change($event, 'group')"
      >
        <option v-for="row in auth.groups" :key="row.id" :value="row.id" class="bg-card">
          {{ row.name }} · {{ $t(`admin.groups.state.${row.status}`) }}
        </option>
      </select>
      <b v-else class="truncate py-2 text-[14px] font-semibold" :title="auth.cohort.name">{{ auth.cohort.name }}</b>
    </label>
    <span
      v-else-if="showGroup && auth.program.delivery === 'open'"
      class="self-center text-[13px] font-semibold text-acc"
    >
      {{ $t("desk.openStudy") }}
    </span>
  </div>
</template>
