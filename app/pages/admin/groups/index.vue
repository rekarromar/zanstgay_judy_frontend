<script setup lang="ts">
interface Group {
  id: string;
  programId: string;
  name: string;
  status: "planned" | "running" | "finished";
  term: { name: string; openedAt: string | null } | null;
  startsAt: string | null;
  endsAt: string | null;
  pending: number;
  inviteCode: string;
  invite: string;
  inviteOpen: boolean;
  accepting: boolean;
  autoAccept: boolean;
  modes: Array<{ mode: string; taken: number; capacity: number | null }>;
}
type Tab = "all" | "running" | "accepting" | "finished";

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.groups") });
const auth = useAdminAuthStore();
const api = useApi();
const toast = useToast();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<Group[]>("/admin/cohorts");
const programGroups = computed(() => data.value?.filter((row) => row.programId === auth.programId) ?? []);
const tab = ref<Tab>("all");
watch(
  () => auth.programId,
  () => (tab.value = "all"),
);
const inTab = (row: Group, value: Tab) =>
  value === "all" || (value === "accepting" ? row.accepting : row.status === value);
const tabs = computed(() =>
  (["all", "running", "accepting", "finished"] as Tab[]).map((value) => ({
    value,
    label: t(`admin.groups.tab.${value}`),
    count: programGroups.value.filter((row) => inTab(row, value)).length,
  })),
);
const rows = computed(() => programGroups.value.filter((row) => inTab(row, tab.value)));
const monthYear = (value: string) => longDate(value).replace(/^\S+\s/, "");

function about(row: Group) {
  if (row.status === "finished")
    return row.startsAt && row.endsAt
      ? t("admin.groups.between", { from: monthYear(row.startsAt), to: monthYear(row.endsAt) })
      : "";
  const parts = [row.startsAt && t("admin.groups.starts", { date: longDate(row.startsAt) })];
  if (row.status === "running" && row.term)
    parts.push(
      row.term.name,
      row.term.openedAt && t("admin.groups.week", { week: num(Math.floor(-daysUntil(row.term.openedAt) / 7) + 1) }),
    );
  if (row.accepting && row.autoAccept) parts.push(t("admin.groups.auto_on"));
  if (row.pending) parts.push(t("admin.groups.pending", { count: num(row.pending) }));
  return parts.filter(Boolean).join("، ");
}

// The panel shows the group of the pressed button.
function go(row: Group, page: string) {
  auth.choose(row.id);
  return navigateTo(`/admin/${page}`);
}

async function setInvite(row: Group, open: boolean) {
  if (!window.confirm(t(open ? "manage.inviteOpen" : "manage.inviteClose", { name: row.name }))) return;
  if (await run(() => api.post(`/admin/cohorts/${row.id}/invite`, { open }), t("common.saved")))
    await Promise.all([refresh(), auth.refresh()]);
}

async function copy(row: Group) {
  await navigator.clipboard.writeText(row.invite).then(
    () => toast.ok(t("common.copied")),
    (caught) => toast.fail(caught),
  );
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.groups')" :text="$t('admin.groups.text')">
      <UiButton size="md" icon="plus" to="/admin/groups/new">{{ $t("admin.groups.new") }}</UiButton>
    </AdminHead>
    <AdminTabs v-model="tab" :tabs="tabs" />
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <div v-else-if="loading" class="space-y-4">
      <UiSkeleton v-for="i in 3" :key="i" class="h-[200px] rounded-2xl" />
    </div>
    <div v-else class="space-y-4">
      <AdminCard v-for="row in rows" :key="row.id" :title="row.name" :text="about(row)">
        <template #side>
          <UiChip small class="self-center" :tone="row.accepting ? 'info' : row.status === 'running' ? 'ok' : 'off'">
            {{
              $t(
                row.accepting && row.status !== "running"
                  ? "admin.groups.accepting"
                  : `admin.groups.state.${row.status}`,
              )
            }}
          </UiChip>
        </template>
        <div class="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 md:gap-x-6">
          <div v-for="mode in [...row.modes].sort((a, b) => a.mode.localeCompare(b.mode))" :key="mode.mode">
            <p class="flex justify-between text-[14px] leading-6">
              <span class="text-mut">{{ $t(`mode.${mode.mode}`) }}</span>
              <b class="font-semibold">
                {{
                  mode.capacity === null
                    ? num(mode.taken)
                    : $t("admin.releases.of", { open: num(mode.taken), total: num(mode.capacity) })
                }}
              </b>
            </p>
            <UiProgressBar
              class="mt-1"
              :value="mode.capacity ? (mode.taken * 100) / mode.capacity : 0"
              :label="$t(`mode.${mode.mode}`)"
            />
          </div>
        </div>
        <p v-if="row.accepting" class="mt-4 flex h-[39px] items-center gap-3 rounded-[10px] bg-sand px-3.5 text-[14px]">
          <Icon name="lucide:link" class="shrink-0 text-[18px] text-mut" />
          <span class="min-w-0 flex-1 truncate text-right font-semibold" dir="ltr">
            {{ row.invite.replace(/^https?:\/\//, "") }}
          </span>
          <button type="button" class="font-semibold text-acc hover:underline" @click="copy(row)">
            {{ $t("admin.copy") }}
          </button>
        </p>
        <div class="mt-4 flex flex-wrap gap-2">
          <template v-if="row.status === 'finished'">
            <UiButton size="sm" variant="plain" @click="go(row, 'members')">{{ $t("admin.groups.results") }}</UiButton>
            <UiButton size="sm" variant="plain" @click="go(row, 'certificates')">
              {{ $t("admin.menu.certificates") }}
            </UiButton>
            <UiButton size="sm" variant="plain" :to="`/admin/groups/${row.id}`">{{ $t("admin.settings") }}</UiButton>
          </template>
          <template v-else-if="row.status === 'running'">
            <UiButton size="sm" @click="go(row, '')">{{ $t("admin.groups.manage") }}</UiButton>
            <UiButton size="sm" variant="plain" @click="go(row, 'releases')">{{ $t("admin.menu.releases") }}</UiButton>
            <UiButton v-if="row.accepting" size="sm" variant="plain" :disabled="busy" @click="setInvite(row, false)">
              {{ $t("admin.groups.close_invite") }}
            </UiButton>
            <UiButton size="sm" variant="plain" :to="`/admin/groups/${row.id}`">{{ $t("admin.settings") }}</UiButton>
          </template>
          <template v-else>
            <UiButton size="sm" @click="go(row, 'requests')">{{ $t("admin.menu.requests") }}</UiButton>
            <UiButton size="sm" variant="plain" :disabled="busy" @click="setInvite(row, !row.accepting)">
              {{ $t(row.accepting ? "admin.groups.close_invite" : "admin.groups.open_invite") }}
            </UiButton>
            <UiButton size="sm" variant="plain" :to="`/admin/groups/${row.id}`">{{ $t("admin.settings") }}</UiButton>
          </template>
        </div>
      </AdminCard>
      <UiEmpty v-if="!rows.length" icon="layers" :text="$t('admin.groups.empty')" />
    </div>
  </div>
</template>
