<script setup lang="ts">
interface Issued {
  id: string;
  enrollmentId: string;
  name: string;
  serial: string;
  grade: number | null;
  issuedAt: string;
  flaggedAt: string | null;
  revokedAt: string | null;
  revokeReason: string | null;
}
interface Eligible {
  nodes: Array<{ id: string; name: string }>;
  node: { id: string; name: string } | null;
  design: { id: string; name: string; placement: { signature?: string } | null } | null;
  ready: number;
  rows: Array<{ id: string; name: string; score: number | null; ready: boolean }>;
  issued: Issued[];
  revoked: Issued[];
}
type Tab = "ready" | "issued" | "revoked";

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager", group: true });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.certificates") });
const auth = useAdminAuthStore();
const api = useApi();
const { run, busy } = useAction();
const nodeId = ref("");
const { data, error, loading, refresh } = useLoad<Eligible>(() =>
  auth.cohortId
    ? `/admin/certificates/eligible?cohortId=${auth.cohortId}${nodeId.value ? `&nodeId=${nodeId.value}` : ""}`
    : null,
);
const tab = ref<Tab>("ready");
const picked = ref(new Set<string>());
const issuing = ref(false);
const all = computed(() => !!data.value?.ready && data.value.ready === picked.value.size);
function pickAll() {
  picked.value = all.value ? new Set() : new Set(data.value?.rows.filter((row) => row.ready).map((row) => row.id));
}
const revoking = reactive({ open: false, row: null as Issued | null, reason: "" });
watch(
  () => auth.cohortId,
  () => (nodeId.value = ""),
);
watch(
  [data, nodeId, () => auth.cohortId],
  () => {
    issuing.value = false;
    picked.value = new Set();
  },
  { immediate: true },
);
const tabs = computed(() => [
  { value: "ready" as Tab, label: t("admin.certificates.tab.ready"), count: data.value?.ready ?? 0 },
  { value: "issued" as Tab, label: t("admin.certificates.tab.issued"), count: data.value?.issued.length ?? 0 },
  { value: "revoked" as Tab, label: t("admin.certificates.tab.revoked"), count: data.value?.revoked.length ?? 0 },
]);
const example = computed(
  () =>
    data.value?.rows.find((row) => picked.value.has(row.id))?.name ??
    data.value?.issued[0]?.name ??
    t("admin.certificates.example"),
);
const readyColumns = computed(() => [
  { key: "pick", width: "54px" },
  { key: "name", label: t("admin.name"), width: "36%" },
  { key: "score", label: t("admin.plan.final"), width: "27%" },
  { key: "state", label: t("admin.state") },
]);
const issuedColumns = computed(() => [
  { key: "name", label: t("admin.name"), width: "35%" },
  { key: "serial", label: t("admin.certificates.number"), width: "17%" },
  { key: "date", label: t("admin.certificates.date"), width: "26%" },
  { key: "do" },
]);

function pick(id: string, on?: boolean) {
  const next = new Set(picked.value);
  if (on) next.add(id);
  else next.delete(id);
  picked.value = next;
}

async function issue() {
  if (!data.value?.node || !data.value.design || !picked.value.size) return;
  if (
    !(await run(
      () => api.post("/admin/certificates", { nodeId: data.value!.node!.id, enrollmentIds: [...picked.value] }),
      t("admin.certificates.issued_done"),
    ))
  )
    return;
  issuing.value = false;
  await refresh();
  tab.value = "issued";
}

async function revoke() {
  if (
    !(await run(
      () => api.post(`/admin/certificates/${revoking.row!.id}/revoke`, { reason: revoking.reason.trim() }),
      t("admin.certificates.revoked_done"),
    ))
  )
    return;
  Object.assign(revoking, { open: false, reason: "" });
  await refresh();
}
</script>

<template>
  <div>
    <AdminHead
      :title="$t('admin.menu.certificates')"
      :text="[auth.cohort?.name, data?.node?.name].filter(Boolean).join('، ')"
    >
      <UiButton v-if="tab === 'ready' && data?.ready" size="md" variant="plain" @click="pickAll">
        {{ t(all ? "manage.clear" : "manage.allReady", { count: num(data.ready) }) }}
      </UiButton>
      <UiButton
        v-if="tab === 'ready'"
        size="md"
        icon="award"
        :disabled="!picked.size || !data?.design"
        @click="issuing = true"
      >
        {{ $t("admin.certificates.issue", { count: num(picked.size) }) }}
      </UiButton>
    </AdminHead>
    <AdminTabs v-model="tab" :tabs="tabs" />
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[534px] rounded-2xl" />
    <UiEmpty v-else-if="!data?.node" icon="award" :text="$t('admin.certificates.none')">
      <UiButton size="md" variant="plain" to="/admin/plan">{{ $t("admin.menu.plan") }}</UiButton>
    </UiEmpty>
    <div v-else class="grid items-start gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_448px]">
      <AdminCard flush class="max-xl:order-2">
        <AdminTable v-if="tab === 'ready'" :columns="readyColumns" :rows="data.rows">
          <template #pick="{ row }">
            <AdminCheck
              :model-value="picked.has(row.id)"
              :disabled="!row.ready"
              :label="row.name"
              @update:model-value="pick(row.id, $event)"
            />
          </template>
          <template #name="{ row }"><AdminPerson :name="row.name" /></template>
          <template #score="{ row }">{{ row.score === null ? "—" : percent(row.score) }}</template>
          <template #state="{ row }">
            <UiChip small :tone="row.ready ? 'ok' : 'clay'">
              {{ $t(row.ready ? "admin.certificates.ready" : "admin.certificates.not_passed") }}
            </UiChip>
          </template>
          <template #phone="{ row }">
            <div class="flex items-center gap-3">
              <AdminCheck
                :model-value="picked.has(row.id)"
                :disabled="!row.ready"
                :label="row.name"
                @update:model-value="pick(row.id, $event)"
              />
              <AdminPerson
                class="flex-1"
                :name="row.name"
                :text="row.score === null ? '' : `${$t('admin.plan.final')} ${percent(row.score)}`"
              />
              <UiChip small :tone="row.ready ? 'ok' : 'clay'">
                {{ $t(row.ready ? "admin.certificates.ready" : "admin.certificates.not_passed") }}
              </UiChip>
            </div>
          </template>
        </AdminTable>
        <AdminTable v-else :columns="issuedColumns" :rows="tab === 'issued' ? data.issued : data.revoked">
          <template #name="{ row }">
            <AdminPerson :name="row.name" :text="tab === 'revoked' ? (row.revokeReason ?? '') : undefined" />
          </template>
          <template #serial="{ row }">
            <span dir="ltr">{{ row.serial }}</span>
          </template>
          <template #date="{ row }">{{ longDate(row.revokedAt ?? row.issuedAt) }}</template>
          <template #do="{ row }">
            <span class="flex justify-end gap-2">
              <UiChip v-if="row.flaggedAt && !row.revokedAt" small tone="gold">
                {{ $t("admin.certificates.flagged") }}
              </UiChip>
              <UiButton
                v-if="tab === 'issued'"
                size="sm"
                variant="plain"
                @click="Object.assign(revoking, { open: true, row })"
              >
                {{ $t("admin.certificates.revoke") }}
              </UiButton>
            </span>
          </template>
          <template #phone="{ row }">
            <div class="flex items-center gap-2">
              <AdminPerson class="flex-1" :name="row.name" :text="row.serial" />
              <UiButton
                v-if="tab === 'issued'"
                size="sm"
                variant="plain"
                @click="Object.assign(revoking, { open: true, row })"
              >
                {{ $t("admin.certificates.revoke") }}
              </UiButton>
            </div>
          </template>
        </AdminTable>
        <UiEmpty
          v-if="!(tab === 'ready' ? data.rows : data[tab]).length"
          icon="award"
          :text="$t(`admin.certificates.empty.${tab}`)"
        />
      </AdminCard>
      <AdminCard :title="$t('admin.certificates.preview')">
        <template #side>
          <NuxtLink to="/admin/templates" class="text-[14px] font-semibold text-acc hover:underline">
            {{ $t("admin.certificates.design") }}
          </NuxtLink>
        </template>
        <UiSelect
          v-if="data.nodes.length > 1"
          v-model="nodeId"
          small
          :aria-label="$t('admin.programs.stage')"
          class="mt-2"
          :options="
            data.nodes.map((row) => ({ value: row.id === data!.node!.id && !nodeId ? '' : row.id, label: row.name }))
          "
        />
        <CertificateCard
          small
          class="mt-3"
          :name="example"
          :title="data.node.name"
          serial=""
          :signature="data.design?.placement?.signature"
        />
        <dl class="mt-3 text-[14px]">
          <div class="flex justify-between border-b border-line py-3 leading-6">
            <dt class="text-mut">{{ $t("admin.certificates.number") }}</dt>
            <dd class="font-semibold">{{ $t("admin.certificates.after") }}</dd>
          </div>
          <div class="flex justify-between py-3 leading-6">
            <dt class="text-mut">{{ $t("admin.certificates.date") }}</dt>
            <dd class="font-semibold">{{ longDate(new Date()) }}</dd>
          </div>
        </dl>
        <p class="mt-2 text-[13.5px] leading-6 text-mut">{{ $t("admin.certificates.note") }}</p>
      </AdminCard>
    </div>
    <UiDialog
      v-model="issuing"
      :title="$t('admin.certificates.issue', { count: num(picked.size) })"
      :text="[auth.cohort?.name, data?.node?.name, data?.design?.name].filter(Boolean).join(' · ')"
    >
      <ul class="mb-3 max-h-48 list-inside list-disc overflow-y-auto rounded-xl bg-wash p-3 text-[15px]">
        <li v-for="row in data?.rows.filter((row) => picked.has(row.id))" :key="row.id">{{ row.name }}</li>
      </ul>
      <p class="mb-3 text-[14px] text-mut">{{ t("admin.certificates.note") }}</p>
      <div class="grid grid-cols-2 gap-2">
        <UiButton size="form" icon="award" :loading="busy" @click="issue">{{ $t("admin.publish") }}</UiButton>
        <UiButton size="form" variant="plain" @click="issuing = false">{{ $t("admin.cancel") }}</UiButton>
      </div>
    </UiDialog>
    <UiDialog
      v-model="revoking.open"
      :title="$t('admin.certificates.revoke')"
      :text="$t('admin.certificates.revoke_text', { name: revoking.row?.name ?? '' })"
    >
      <form @submit.prevent="revoke">
        <UiInput v-model="revoking.reason" small required icon="pencil" :maxlength="500" :label="$t('admin.reason')" />
        <div class="mt-4 grid grid-cols-2 gap-2">
          <UiButton
            type="submit"
            size="form"
            variant="danger"
            :disabled="revoking.reason.trim().length < 3"
            :loading="busy"
          >
            {{ $t("admin.certificates.revoke") }}
          </UiButton>
          <UiButton size="form" variant="plain" @click="revoking.open = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
