<script setup lang="ts">
import type { JoinRequest } from "~~/shared/types/admin";

interface Requests {
  modes: Array<{ mode: string; taken: number; capacity: number | null }>;
  counts: Record<string, number>;
  rows: JoinRequest[];
}
type Status = "pending" | "accepted" | "rejected";

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager", group: true });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.requests") });
const auth = useAdminAuthStore();
const toast = useToast();
const api = useApi();
const status = ref<Status>("pending");
const path = useCohortPath("/requests?status=");
const { data, error, loading, refresh } = useLoad<Requests>(() => (path() ? path() + status.value : null));
const elsewhere = computed(() => auth.context.cohorts.find((row) => row.requests && row.id !== auth.cohortId));
const large = useMediaQuery("(width >= 768px)");
const chosen = ref("");
const current = computed(() => data.value?.rows.find((row) => row.id === chosen.value) ?? data.value?.rows[0]);
const tabs = computed(() =>
  (["pending", "accepted", "rejected"] as Status[]).map((value) => ({
    value,
    label: t(`admin.requests.tab.${value}`),
    count: data.value?.counts[value] ?? 0,
  })),
);
// Requests that meet the rules can be accepted together. The others need a written reason.
const fitting = computed(() =>
  status.value === "pending" ? (data.value?.rows ?? []).filter((row) => !row.problem) : [],
);
const ticked = ref(new Set<string>());
const picked = computed(() => fitting.value.filter((row) => ticked.value.has(row.id)));
const allPicked = computed(() => !!fitting.value.length && picked.value.length === fitting.value.length);
const accepting = ref(false);
watch([status, () => auth.cohortId], () => (ticked.value = new Set()));

function pick(id: string, on?: boolean) {
  const next = new Set(ticked.value);
  if (on) next.add(id);
  else next.delete(id);
  ticked.value = next;
}

function pickAll(on?: boolean) {
  ticked.value = new Set(on ? fitting.value.map((row) => row.id) : []);
}

const columns = computed(() => [
  ...(fitting.value.length ? [{ key: "pick", width: "54px" }] : []),
  { key: "name", label: t("admin.name"), width: "30%" },
  { key: "mode", label: t("admin.mode"), width: "12%" },
  { key: "age", label: t("admin.age"), width: "11%" },
  {
    key: "wait",
    label: t(status.value === "pending" ? "admin.requests.waiting" : "admin.requests.decided"),
    width: "14.5%",
  },
  { key: "rules", label: t("admin.requests.rules") },
  { key: "go", width: "62px" },
]);

// On a phone a request has its own page.
function show(row: JoinRequest) {
  if (large.value) chosen.value = row.id;
  else return navigateTo({ path: `/admin/requests/${row.id}`, query: { status: status.value } });
}

async function copyInvite() {
  try {
    await navigator.clipboard.writeText((await api.get<{ invite: string }>(`/admin/cohorts/${auth.cohortId}`)).invite);
    toast.ok(t("common.copied"));
  } catch (caught) {
    toast.fail(caught);
  }
}
</script>

<template>
  <div>
    <AdminHead
      :title="$t('admin.menu.requests')"
      :text="
        auth.cohort ? $t('admin.requests.text', { group: auth.cohort.name, count: num(data?.counts.pending ?? 0) }) : ''
      "
    >
      <UiButton v-if="auth.cohortId" size="md" variant="plain" icon="link" @click="copyInvite">
        {{ $t("admin.requests.copy") }}
      </UiButton>
    </AdminHead>
    <p
      v-if="data && !data.counts.pending && elsewhere"
      class="mb-4 flex items-center gap-3 rounded-[10px] bg-goldbg px-3.5 py-2.5 text-[14px]"
    >
      <span class="flex-1">
        {{ $t("admin.requests.elsewhere", { group: elsewhere.name, count: num(elsewhere.requests) }) }}
      </span>
      <UiButton size="sm" variant="plain" @click="auth.choose(elsewhere.id)">{{ $t("admin.show") }}</UiButton>
    </p>
    <AdminTabs v-model="status" :tabs="tabs" />
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[412px] rounded-2xl" />
    <div
      v-else-if="data"
      class="grid items-start gap-4 md:gap-6"
      :class="current && 'xl:grid-cols-[minmax(0,1fr)_352px]'"
    >
      <div class="space-y-4 md:space-y-6">
        <div class="grid grid-cols-2 gap-3 md:gap-4">
          <section
            v-for="mode in [...data.modes].sort((a, b) => a.mode.localeCompare(b.mode))"
            :key="mode.mode"
            class="rounded-2xl glass-card px-3.5 py-3.5 md:px-[25px] md:py-[18px]"
          >
            <p class="flex justify-between text-[15px] leading-7">
              <b class="font-semibold">{{ $t("admin.requests.places", { mode: $t(`mode.${mode.mode}`) }) }}</b>
              <span v-if="mode.capacity !== null" class="text-mut">
                {{ $t("admin.requests.left", { count: num(Math.max(0, mode.capacity - mode.taken)) }) }}
              </span>
            </p>
            <UiProgressBar
              class="my-1.5"
              :value="mode.capacity ? (mode.taken * 100) / mode.capacity : 0"
              :label="$t(`mode.${mode.mode}`)"
            />
            <p class="text-[14px] leading-7 text-mut">
              {{
                mode.capacity === null
                  ? $t("admin.requests.no_limit", { taken: num(mode.taken) })
                  : $t("admin.requests.taken", { taken: num(mode.taken), all: num(mode.capacity) })
              }}
            </p>
          </section>
        </div>
        <AdminCard flush>
          <div
            v-if="fitting.length"
            class="flex min-h-[62px] flex-wrap items-center gap-3 border-b border-line px-4 py-2.5 md:px-[25px]"
          >
            <label class="flex cursor-pointer items-center gap-3 text-[14px] font-semibold">
              <AdminCheck
                :model-value="allPicked"
                :label="$t('admin.requests.pick_all')"
                @update:model-value="pickAll"
              />
              {{ picked.length ? $t("admin.picked", { count: num(picked.length) }) : $t("admin.requests.pick_all") }}
            </label>
            <UiButton size="sm" icon="check" class="ms-auto" @click="accepting = true">
              {{
                picked.length && !allPicked
                  ? $t("admin.requests.accept_picked", { count: num(picked.length) })
                  : $t("admin.requests.accept_all", { count: num(fitting.length) })
              }}
            </UiButton>
          </div>
          <AdminTable :columns="columns" :rows="data.rows" opens :active="large ? current?.id : null" @open="show">
            <template #pick="{ row }">
              <AdminCheck
                :model-value="ticked.has(row.id)"
                :label="row.name"
                :disabled="!!row.problem"
                @update:model-value="pick(row.id, $event)"
              />
            </template>
            <template #name="{ row }"><AdminPerson :name="row.name" /></template>
            <template #mode="{ row }">{{ $t(`mode.${row.mode}`) }}</template>
            <template #age="{ row }">
              {{ row.age === null ? "—" : $t("admin.years", { count: num(row.age) }) }}
            </template>
            <template #wait="{ row }">{{ since(row.decidedAt ?? row.createdAt) }}</template>
            <template #rules="{ row }">
              <UiChip small :tone="row.problem ? (row.problem.code === 'profile_incomplete' ? 'gold' : 'clay') : 'ok'">
                {{ $t(`admin.requests.problem.${row.problem?.code ?? "none"}`) }}
              </UiChip>
            </template>
            <template #go><Icon name="lucide:chevron-left" class="ms-auto !block text-[19px] text-mut" /></template>
            <template #phone="{ row }">
              <div class="flex items-center gap-2">
                <AdminCheck
                  v-if="fitting.length"
                  :model-value="ticked.has(row.id)"
                  :label="row.name"
                  :disabled="!!row.problem"
                  @update:model-value="pick(row.id, $event)"
                />
                <AdminPerson
                  class="flex-1"
                  :name="row.name"
                  :text="`${$t(`mode.${row.mode}`)}${row.age === null ? '' : `، ${$t('admin.years', { count: num(row.age) })}`}`"
                />
                <UiChip
                  small
                  :tone="row.problem ? (row.problem.code === 'profile_incomplete' ? 'gold' : 'clay') : 'ok'"
                >
                  {{ $t(`admin.requests.problem.${row.problem?.code ?? "none"}`) }}
                </UiChip>
              </div>
            </template>
          </AdminTable>
          <UiEmpty v-if="!data.rows.length" icon="mail" :text="$t(`admin.requests.empty.${status}`)" />
        </AdminCard>
      </div>
      <AdminRequestPanel v-if="current && large" :key="current.id" :request="current" @done="refresh()" />
    </div>
    <AdminAcceptDialog v-model="accepting" :requests="picked.length ? picked : fitting" @done="refresh()" />
  </div>
</template>
