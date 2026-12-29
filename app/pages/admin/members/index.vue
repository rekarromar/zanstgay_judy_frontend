<script setup lang="ts">
interface Member {
  id: string;
  name: string;
  email: string;
  mode: "online" | "in_person";
  progress: number;
  lastScore: number | null;
  lastSeenAt: string | null;
  status: "ok" | "help" | "quiz";
}
type Tab = "all" | Member["mode"];

const LIMIT = 20;
const ICONS = { all: "users", online: "monitor", in_person: "map-pin" };
definePageMeta({ layout: "admin", middleware: "admin-auth", group: true });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.members") });
const auth = useAdminAuthStore();
const api = useApi();
const route = useRoute();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<{ rows: Member[] }>(useCohortPath("/progress"));
const tab = ref<Tab>("all");
// Show only the members who need help.
const help = ref(route.query.tab === "help");
const text = ref("");
const page = ref(1);
const picked = ref(new Set<string>());
const dialog = ref<"add" | "notify" | "move" | "remove" | null>(null);
const dialogModel = (name: "add" | "notify" | "move" | "remove") =>
  computed({ get: () => dialog.value === name, set: (open) => (dialog.value = open ? name : null) });
const adding = dialogModel("add");
const notifying = dialogModel("notify");
const moving = dialogModel("move");
const removing = dialogModel("remove");
const form = reactive({ email: "", mode: "online", overrideReason: "", ask: false });

const inTab = (row: Member, value: Tab) => value === "all" || row.mode === value;
const rows = computed(() => data.value?.rows ?? []);
const count = (value: Tab) => rows.value.filter((row) => inTab(row, value)).length;
const helpCount = computed(() => rows.value.filter((row) => inTab(row, tab.value) && row.status === "help").length);
const tabs = computed(() =>
  (["all", "online", "in_person"] as Tab[]).map((value) => ({
    value,
    label: t(`admin.members.tab.${value}`),
    icon: ICONS[value],
    count: count(value),
  })),
);
const found = computed(() =>
  rows.value.filter(
    (row) =>
      inTab(row, tab.value) &&
      (!help.value || row.status === "help") &&
      (row.name.includes(text.value.trim()) || row.email.includes(text.value.trim().toLowerCase())),
  ),
);
const shown = computed(() => found.value.slice((page.value - 1) * LIMIT, page.value * LIMIT));
const ids = computed(() => [...picked.value]);
watch([tab, text, help], () => (page.value = 1));
watch(
  () => auth.cohortId,
  () => (picked.value = new Set()),
);

const TONES = { ok: "ok", help: "gold", quiz: "info" } as const;
const columns = computed(() => [
  { key: "pick", width: "54px" },
  { key: "name", label: t("admin.name"), width: "22%" },
  { key: "mode", label: t("admin.mode"), width: "9%" },
  { key: "progress", label: t("admin.progress"), width: "22.5%" },
  { key: "score", label: t("admin.members.last_quiz"), width: "8.5%", wide: true },
  { key: "seen", label: t("admin.last_seen"), width: "11%" },
  { key: "status", label: t("admin.state") },
]);

function pick(id: string, on?: boolean) {
  const next = new Set(picked.value);
  if (on) next.add(id);
  else next.delete(id);
  picked.value = next;
}

function reload() {
  picked.value = new Set();
  return Promise.all([refresh(), auth.refresh()]);
}

// Adding someone who does not meet the rules asks for a reason.
async function add() {
  const body = {
    email: form.email.trim(),
    mode: form.mode,
    ...(form.overrideReason.trim() && { overrideReason: form.overrideReason.trim() }),
  };
  const done = await run(async () => {
    try {
      return await api.post(`/admin/cohorts/${auth.cohortId}/members`, body);
    } catch (caught) {
      form.ask = ["not_eligible", "profile_incomplete", "cohort_full"].includes(apiCode(caught));
      throw caught;
    }
  }, t("admin.members.added"));
  if (!done) return;
  Object.assign(form, { email: "", overrideReason: "", ask: false });
  dialog.value = null;
  await reload();
}

// The shown list as a file for a spreadsheet.
function download() {
  const head = [
    t("admin.name"),
    t("auth.email"),
    t("admin.mode"),
    t("admin.progress"),
    t("admin.members.last_quiz"),
    t("admin.last_seen"),
    t("admin.state"),
  ];
  // A cell that starts like a formula is kept as text.
  const cell = (value: unknown) =>
    `"${String(value ?? "")
      .replace(/^([=+\-@\t\r])/, "'$1")
      .replaceAll('"', '""')}"`;
  const lines = found.value.map((row) => [
    row.name,
    row.email,
    t(`mode.${row.mode}`),
    row.progress,
    row.lastScore,
    row.lastSeenAt?.slice(0, 10),
    t(`admin.members.status.${row.status}`),
  ]);
  const url = URL.createObjectURL(
    new Blob([`\uFEFF${[head, ...lines].map((line) => line.map(cell).join(",")).join("\r\n")}`], {
      type: "text/csv;charset=utf-8",
    }),
  );
  Object.assign(document.createElement("a"), { href: url, download: `${auth.cohort?.name ?? "judi"}.csv` }).click();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <div>
    <AdminHead
      :title="$t('admin.menu.members')"
      :text="
        $t('admin.members.text', {
          count: num(count('all')),
          online: num(count('online')),
          place: num(count('in_person')),
        })
      "
    >
      <UiButton size="md" variant="plain" icon="download" :disabled="!found.length" @click="download">
        {{ $t("admin.members.download") }}
      </UiButton>
      <UiButton v-if="auth.can('manager')" size="md" icon="plus" :disabled="!auth.cohortId" @click="dialog = 'add'">
        {{ $t("admin.members.add") }}
      </UiButton>
    </AdminHead>
    <AdminTabs v-model="tab" :tabs="tabs" />
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[668px] rounded-2xl" />
    <AdminCard v-else flush>
      <div class="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3.5 md:px-[25px]">
        <div class="relative w-full md:w-[299px]">
          <Icon name="lucide:search" class="absolute start-3.5 top-1/2 -translate-y-1/2 text-[18px] text-mut" />
          <input
            v-model="text"
            type="search"
            class="h-[43px] w-full rounded-[10px] border border-field bg-card pe-3 ps-[42px] text-[14px] outline-none placeholder:text-mut focus:border-acc"
            :placeholder="$t('admin.members.search')"
            :aria-label="$t('admin.members.search')"
          />
        </div>
        <button
          type="button"
          class="flex h-[43px] items-center gap-2 rounded-[10px] border px-3.5 text-[14px] font-semibold"
          :class="help ? 'border-acc bg-acc/10 text-acc' : 'border-field text-mut hover:text-acc'"
          :aria-pressed="help"
          @click="help = !help"
        >
          <Icon :name="help ? 'lucide:check' : 'lucide:life-buoy'" class="text-[18px]" />
          {{ $t("admin.members.status.help") }} ({{ num(helpCount) }})
        </button>
        <div v-if="ids.length" class="ms-auto flex flex-wrap items-center gap-3">
          <b class="text-[14px] font-semibold">{{ $t("admin.picked", { count: num(ids.length) }) }}</b>
          <UiButton size="sm" variant="plain" icon="bell" @click="dialog = 'notify'">
            {{ $t("admin.members.notify") }}
          </UiButton>
          <UiButton v-if="auth.can('manager')" size="sm" variant="plain" @click="dialog = 'move'">
            {{ $t("admin.members.move") }}
          </UiButton>
          <UiButton v-if="auth.can('manager')" size="sm" variant="danger" icon="user-x" @click="dialog = 'remove'">
            {{ $t("admin.member.remove") }}
          </UiButton>
        </div>
      </div>
      <AdminTable :columns="columns" :rows="shown" opens @open="navigateTo(`/admin/members/${$event.id}`)">
        <template #pick="{ row }">
          <AdminCheck :model-value="picked.has(row.id)" :label="row.name" @update:model-value="pick(row.id, $event)" />
        </template>
        <template #name="{ row }"><AdminPerson :name="row.name" /></template>
        <template #mode="{ row }">{{ $t(`mode.${row.mode}`) }}</template>
        <template #progress="{ row }">
          <span class="flex items-center gap-2">
            <UiProgressBar class="w-[110px] md:max-xl:w-16" :value="row.progress" :label="row.name" />
            <b class="text-[14px] font-semibold">{{ percent(row.progress) }}</b>
          </span>
        </template>
        <template #score="{ row }">{{ row.lastScore === null ? "—" : percent(row.lastScore) }}</template>
        <template #seen="{ row }">{{ row.lastSeenAt ? since(row.lastSeenAt) : $t("admin.never") }}</template>
        <template #status="{ row }">
          <UiChip small :tone="TONES[row.status]">{{ $t(`admin.members.status.${row.status}`) }}</UiChip>
        </template>
        <template #phone="{ row }">
          <div class="flex items-center gap-2">
            <AdminPerson
              class="flex-1"
              :name="row.name"
              :text="`${$t(`mode.${row.mode}`)}، ${percent(row.progress)}`"
            />
            <UiChip small :tone="TONES[row.status]">{{ $t(`admin.members.status.${row.status}`) }}</UiChip>
          </div>
        </template>
      </AdminTable>
      <UiEmpty
        v-if="!shown.length"
        icon="users"
        :text="$t(rows.length ? 'admin.nothing_found' : 'admin.members.empty')"
      />
      <AdminPager v-model="page" :limit="LIMIT" :total="found.length" />
    </AdminCard>

    <AdminNotifyDialog v-model="notifying" :ids="ids" @done="picked = new Set()" />
    <AdminRemoveDialog v-model="removing" :members="rows.filter((row) => picked.has(row.id))" @done="reload" />
    <AdminMoveDialog v-model="moving" :members="rows.filter((row) => picked.has(row.id))" @done="reload" />
    <UiDialog v-model="adding" :title="$t('admin.members.add')" :text="$t('admin.members.add_text')">
      <form class="space-y-4" @submit.prevent="add">
        <UiInput
          v-model="form.email"
          small
          type="email"
          icon="mail"
          ltr
          required
          :label="$t('auth.email')"
          placeholder="name@example.com"
        />
        <UiField small :label="$t('admin.mode')">
          <div class="grid grid-cols-2 gap-2">
            <UiChoice v-model="form.mode" small name="mode" value="online">{{ $t("mode.online") }}</UiChoice>
            <UiChoice v-model="form.mode" small name="mode" value="in_person">{{ $t("mode.in_person") }}</UiChoice>
          </div>
        </UiField>
        <UiInput
          v-if="form.ask"
          v-model="form.overrideReason"
          small
          icon="pencil"
          :label="$t('admin.requests.force_reason')"
        />
        <div class="grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" :loading="busy">{{ $t("admin.add") }}</UiButton>
          <UiButton size="form" variant="plain" @click="dialog = null">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
