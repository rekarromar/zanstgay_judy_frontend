<script setup lang="ts">
import type { AttendanceReport } from "~~/shared/types/attendance";

type Result = "passed" | "failed" | null;
interface Detail {
  id: string;
  name: string;
  email: string;
  mode: string;
  gender: string | null;
  age: number | null;
  country: string | null;
  city: string | null;
  phone: string | null;
  joinedAt: string;
  lastSeenAt: string | null;
  progress: number;
  pages: number;
  books: number;
  term: { name: string } | null;
  lastQuiz: { score: number; title: string } | null;
  items: Array<{
    id: string;
    title: string;
    field: string;
    type: string;
    progress: number;
    manual: Result;
    state: string;
  }>;
  nodes: Array<{ id: string; name: string; depth: number; passed: boolean; manual: Result; parentId: string | null }>;
  exams: Array<{
    attemptId: string;
    title: string;
    parent: string;
    score: number;
    passed: boolean;
    held: boolean;
    exhausted: boolean;
  }>;
  history: Array<{ kind: string; name: string; detail?: string; at: string }>;
}

definePageMeta({ layout: "admin", middleware: "admin-auth", group: true });
const { t } = useI18n();
const auth = useAdminAuthStore();
const api = useApi();
const { run, busy } = useAction();
const id = useRoute().params.enrollmentId as string;
const { data, error, loading, refresh } = useLoad<Detail>(`/admin/enrollments/${id}`);
useHead({ title: () => data.value?.name ?? t("admin.menu.members") });
const { data: attendance } = useLoad<AttendanceReport>(`/admin/enrollments/${id}/attendance`);
const notifying = ref(false);
const moving = ref(false);
const removing = ref(false);
const manual = reactive({ open: false, path: "", title: "", status: "none" as "none" | "passed" | "failed", note: "" });
const retry = reactive({ open: false, id: "", title: "", reason: "" });
const facts = computed(() => {
  const row = data.value!;
  return [
    [t("auth.email"), row.email],
    [t("account.phone"), row.phone],
    [t("auth.gender"), row.gender && t(`auth.${row.gender}`)],
    [t("admin.age"), row.age === null ? null : t("admin.years", { count: num(row.age) })],
    [t("account.country"), row.country && t(`country.${row.country}`)],
    [t("account.city"), row.city],
  ];
});
const columns = computed(() => [
  { key: "title", label: t("admin.subject"), width: "30%" },
  { key: "progress", label: t("admin.progress"), width: "30%" },
  { key: "state", label: t("admin.state"), width: "19%" },
  { key: "do" },
]);
const TONES: Record<string, "ok" | "clay" | "info" | "off"> = {
  passed: "ok",
  failed: "clay",
  stuck: "clay",
  studying: "info",
};
// Stages, each followed by its terms.
const nodes = computed(() => {
  const inside = (parentId: string | null): Detail["nodes"] =>
    (data.value?.nodes ?? [])
      .filter((node) => node.parentId === parentId)
      .flatMap((node) => [node, ...inside(node.id)]);
  return inside(null);
});
const visible = computed(() => (data.value?.exams ?? []).filter((exam) => !exam.held));

function openManual(kind: "item" | "node", row: { id: string; manual: Result }, title: string) {
  Object.assign(manual, {
    open: true,
    path: `/admin/enrollments/${id}/${kind}-results/${row.id}`,
    title,
    status: row.manual ?? "none",
    note: "",
  });
}

async function saveManual() {
  if (
    !(await run(
      () =>
        api.put(manual.path, {
          status: manual.status === "none" ? null : manual.status,
          ...(manual.note.trim() && { note: manual.note.trim() }),
        }),
      t("common.saved"),
    ))
  )
    return;
  manual.open = false;
  await refresh();
}

async function saveRetry() {
  if (
    !(await run(
      () => api.post(`/admin/attempts/${retry.id}/retry-credit`, { reason: retry.reason.trim() }),
      t("admin.member.retry_done"),
    ))
  )
    return;
  Object.assign(retry, { open: false, reason: "" });
  await refresh();
}

const reload = () => Promise.all([refresh(), auth.refresh()]);

async function leave() {
  await auth.refresh();
  await navigateTo("/admin/members");
}
</script>

<template>
  <div>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <div v-else-if="loading || !data" class="space-y-6">
      <UiSkeleton class="h-20 w-80" />
      <UiSkeleton class="h-[600px] rounded-2xl" />
    </div>
    <template v-else>
      <AdminHead
        :title="data.name"
        :text="$t('admin.member.text', { mode: $t(`mode.${data.mode}`), date: longDate(data.joinedAt) })"
        back="/admin/members"
        :back-text="$t('admin.menu.members')"
      >
        <UiButton v-if="auth.can('manager')" size="md" variant="danger" icon="user-x" @click="removing = true">
          {{ $t("admin.member.remove") }}
        </UiButton>
        <UiButton v-if="auth.can('manager')" size="md" variant="plain" icon="layers" @click="moving = true">
          {{ $t("admin.members.move_do") }}
        </UiButton>
        <UiButton size="md" icon="bell" @click="notifying = true">{{ $t("admin.members.notify") }}</UiButton>
      </AdminHead>
      <div class="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <AdminStat
          :label="$t('admin.progress')"
          :value="percent(data.progress)"
          :text="data.term ? $t('admin.in', { name: data.term.name }) : ''"
        />
        <AdminStat
          :label="$t('admin.members.last_quiz')"
          :value="data.lastQuiz ? percent(data.lastQuiz.score) : '—'"
          :text="data.lastQuiz?.title"
        />
        <AdminStat
          :label="$t('admin.member.pages')"
          :value="num(data.pages)"
          :text="data.books ? $t('admin.member.books', { count: word(data.books) }) : $t('admin.member.no_books')"
        />
        <AdminStat
          :label="$t('admin.last_seen')"
          :value="data.lastSeenAt ? since(data.lastSeenAt) : '—'"
          :text="data.lastSeenAt ? $t('admin.member.at', { time: clockLong(data.lastSeenAt) }) : $t('admin.never')"
        />
      </div>
      <AdminCard :title="$t('admin.member.info')" class="mt-4 md:mt-6">
        <dl class="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3 xl:grid-cols-[1.8fr_repeat(5,minmax(0,1fr))]">
          <div v-for="[label, value] in facts" :key="String(label)" class="min-w-0">
            <dt class="text-[14px] leading-6 text-mut">{{ label }}</dt>
            <dd class="text-[15px] font-semibold leading-6 [overflow-wrap:anywhere]">
              <bdi>{{ value || "—" }}</bdi>
            </dd>
          </div>
        </dl>
      </AdminCard>
      <div class="mt-4 grid items-start gap-4 md:mt-6 md:gap-6 xl:grid-cols-[minmax(0,1fr)_392px]">
        <AdminCard flush>
          <AdminTable low :columns="columns" :rows="data.items" class="[&_td]:py-[11px]">
            <template #title="{ row }">
              <span class="flex items-center gap-3 text-[14px] font-semibold">
                <UiStar :size="16" :color="fieldColor(row.field)" />
                {{ row.title }}
              </span>
            </template>
            <template #progress="{ row }">
              <span class="flex items-center gap-2">
                <UiProgressBar class="w-[150px] md:max-xl:w-24" :value="row.progress" :label="row.title" />
                <b class="text-[14px] font-semibold">{{ percent(row.progress) }}</b>
              </span>
            </template>
            <template #state="{ row }">
              <UiChip small :tone="TONES[row.state] ?? 'off'">{{ $t(`admin.member.state.${row.state}`) }}</UiChip>
            </template>
            <template #do="{ row }">
              <UiButton size="sm" variant="plain" class="ms-auto !flex" @click="openManual('item', row, row.title)">
                {{ $t("admin.member.manual") }}
              </UiButton>
            </template>
            <template #phone="{ row }">
              <button type="button" class="block w-full text-start" @click="openManual('item', row, row.title)">
                <span class="flex items-center gap-3">
                  <UiStar :size="16" :color="fieldColor(row.field)" />
                  <b class="flex-1 text-[14px] font-semibold">{{ row.title }}</b>
                  <UiChip small :tone="TONES[row.state] ?? 'off'">{{ $t(`admin.member.state.${row.state}`) }}</UiChip>
                </span>
                <span class="mt-2.5 flex items-center gap-2 pe-0">
                  <UiProgressBar class="w-[150px]" :value="row.progress" :label="row.title" />
                  <b class="text-[14px] font-semibold">{{ percent(row.progress) }}</b>
                </span>
              </button>
            </template>
          </AdminTable>
          <UiEmpty v-if="!data.items.length" icon="book-open" :text="$t('admin.overview.no_term')" />
        </AdminCard>
        <div class="space-y-4 md:space-y-6">
          <AdminCard :title="$t('admin.member.exams')">
            <ul class="mt-1">
              <li
                v-for="exam in data.exams"
                :key="exam.attemptId"
                class="flex items-center gap-3 border-b border-line py-3"
              >
                <div class="min-w-0 flex-1">
                  <h3 class="text-[15px] font-semibold leading-6">{{ exam.title }}</h3>
                  <p class="truncate text-[14px] leading-[22px] text-mut">{{ exam.parent }}</p>
                </div>
                <b class="text-[15px] font-semibold">{{ percent(exam.score) }}</b>
                <UiChip small :tone="exam.held ? 'gold' : exam.passed ? 'ok' : 'clay'">
                  {{ $t(exam.held ? "admin.member.held" : exam.passed ? "admin.member.pass" : "admin.member.fail") }}
                </UiChip>
              </li>
            </ul>
            <p v-if="!data.exams.length" class="py-6 text-center text-[14px] text-mut">
              {{ $t("admin.member.no_exams") }}
            </p>
            <template v-if="auth.can('manager')">
              <div
                v-for="exam in visible.filter((row) => row.exhausted)"
                :key="exam.attemptId"
                class="mt-4 flex items-center gap-3 rounded-[10px] bg-goldbg px-3.5 py-2.5 text-[14px] leading-6"
              >
                <p class="flex-1">{{ $t("admin.member.exhausted", { exam: exam.title, parent: exam.parent }) }}</p>
                <UiButton
                  size="sm"
                  variant="plain"
                  @click="
                    Object.assign(retry, { open: true, id: exam.attemptId, title: `${exam.title}، ${exam.parent}` })
                  "
                >
                  {{ $t("admin.member.retry") }}
                </UiButton>
              </div>
            </template>
          </AdminCard>
          <AdminCard v-if="attendance?.inPerson || attendance?.rows.length" :title="$t('attendance.title')">
            <AttendanceReport :report="attendance!" class="mt-3" />
          </AdminCard>
          <AdminCard :title="$t('admin.member.history')">
            <ul class="mt-1">
              <li
                v-for="(row, i) in data.history"
                :key="i"
                class="flex items-center gap-3 border-b border-line py-2.5 text-[14px] leading-6 last:border-0"
              >
                <UiStar :size="14" halo />
                <span class="min-w-0 flex-1">
                  {{
                    $t(`admin.member.event.${row.kind === "member" ? row.name : row.kind}`, {
                      name: row.name,
                      detail: row.detail,
                    })
                  }}
                </span>
                <span class="shrink-0 text-[12.5px] text-mut">{{ monthDate(row.at) }}</span>
              </li>
            </ul>
          </AdminCard>
          <AdminCard>
            <details class="group">
              <summary class="flex list-none items-center justify-between text-[18px] font-bold leading-[29px]">
                {{ $t("admin.member.stages") }}
                <Icon name="lucide:chevron-down" class="text-[18px] text-mut group-open:rotate-180" />
              </summary>
              <ul class="mt-1">
                <li
                  v-for="node in nodes"
                  :key="node.id"
                  class="flex items-center gap-3 border-b border-line py-2 text-[14px] last:border-0"
                >
                  <span class="flex-1" :class="node.depth === 1 ? 'font-semibold' : 'ps-4'">{{ node.name }}</span>
                  <UiChip v-if="node.passed" small tone="ok">{{ $t("admin.member.pass") }}</UiChip>
                  <button
                    type="button"
                    class="text-[13.5px] font-semibold text-acc hover:underline"
                    @click="openManual('node', node, node.name)"
                  >
                    {{ $t("admin.member.manual") }}
                  </button>
                </li>
              </ul>
            </details>
          </AdminCard>
        </div>
      </div>
      <AdminNotifyDialog v-model="notifying" :ids="[id]" />
      <AdminMoveDialog v-model="moving" :members="[data]" @done="reload" />
      <UiDialog
        v-model="manual.open"
        :title="$t('admin.member.manual')"
        :text="$t('admin.member.manual_text', { title: manual.title })"
      >
        <form class="space-y-2.5" @submit.prevent="saveManual">
          <UiChoice
            v-for="value in ['none', 'passed', 'failed']"
            :key="value"
            v-model="manual.status"
            small
            name="manual"
            :value="value"
          >
            {{ $t(`admin.member.manual_value.${value}`) }}
          </UiChoice>
          <UiInput v-model="manual.note" small icon="pencil" class="!mt-4" :maxlength="500" :label="$t('admin.note')" />
          <div class="!mt-4 grid grid-cols-2 gap-2">
            <UiButton type="submit" size="form" :loading="busy">{{ $t("common.save") }}</UiButton>
            <UiButton size="form" variant="plain" @click="manual.open = false">{{ $t("admin.cancel") }}</UiButton>
          </div>
        </form>
      </UiDialog>
      <UiDialog v-model="retry.open" :title="$t('admin.member.retry')" :text="retry.title">
        <form @submit.prevent="saveRetry">
          <UiInput v-model="retry.reason" small icon="pencil" required :label="$t('admin.reason')" />
          <div class="mt-4 grid grid-cols-2 gap-2">
            <UiButton type="submit" size="form" :disabled="retry.reason.trim().length < 3" :loading="busy">
              {{ $t("admin.member.retry_do") }}
            </UiButton>
            <UiButton size="form" variant="plain" @click="retry.open = false">{{ $t("admin.cancel") }}</UiButton>
          </div>
        </form>
      </UiDialog>
      <AdminRemoveDialog v-model="removing" :members="[data]" @done="leave" />
    </template>
  </div>
</template>
