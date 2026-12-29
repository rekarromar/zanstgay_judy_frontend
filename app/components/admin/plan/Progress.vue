<!-- Group progress for this subject uses the same rules as the member page. -->
<script setup lang="ts">
interface Member {
  id: string;
  name: string;
  completed: number;
  total: number;
  progress: number;
  state: "passed" | "failed" | "stuck" | "studying" | "waiting";
}
const { itemId } = defineProps<{ itemId: string }>();
const auth = useAdminAuthStore();
const { data, error, loading, refresh } = useLoad<Member[]>(() =>
  auth.cohortId ? `/admin/cohorts/${auth.cohortId}/items/${itemId}/progress` : null,
);
const query = ref("");
const page = ref(1);
const limit = 20;
const rows = computed(() => (data.value ?? []).filter((row) => row.name.includes(query.value.trim())));
const passed = computed(() => (data.value ?? []).filter((row) => row.state === "passed").length);
watch([query, data], () => (page.value = 1));
</script>
<template>
  <UiLoadError v-if="error" :error="error" @retry="refresh()" />
  <UiSkeleton v-else-if="loading" class="h-44 rounded-2xl" />
  <AdminCard
    v-else
    :title="$t('hub.cohort', { name: auth.cohort?.name })"
    :text="$t('hub.passed', { count: num(passed) })"
  >
    <template #side>
      <UiInput v-if="data?.length" v-model="query" small icon="search" :placeholder="$t('admin.find')" />
    </template>
    <NuxtLink
      v-for="row in rows.slice((page - 1) * limit, page * limit)"
      :key="row.id"
      :to="`/admin/members/${row.id}`"
      class="grid items-center gap-2 border-b border-line py-3 text-[15px] hover:bg-wash md:grid-cols-[1fr_1fr_auto_auto] md:gap-5"
    >
      <b class="font-semibold">{{ row.name }}</b>
      <span class="flex items-center gap-3">
        <UiProgressBar class="flex-1" :value="row.progress" :label="row.name" />
        {{ percent(row.progress) }}
      </span>
      <span class="text-[14px] text-mut">
        {{ $t("hub.completed", { done: num(row.completed), total: num(row.total) }) }}
      </span>
      <UiChip
        class="justify-self-start"
        small
        :tone="row.state === 'passed' ? 'ok' : row.state === 'failed' || row.state === 'stuck' ? 'clay' : 'info'"
      >
        {{ $t(`admin.member.state.${row.state}`) }}
      </UiChip>
    </NuxtLink>
    <UiEmpty v-if="!rows.length" icon="users" :text="$t(data?.length ? 'admin.nothing_found' : 'hub.noMembers')" />
    <AdminPager v-model="page" :limit="limit" :total="rows.length" />
  </AdminCard>
</template>
