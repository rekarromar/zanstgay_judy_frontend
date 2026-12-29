<script setup lang="ts">
import type {
  Release,
  ReleaseStatus as Status,
  ReleaseRow as Row,
  ReleaseNode as Node,
  ReleaseItem as Item,
  ReleaseSection as Section,
} from "~/composables/useReleaseTree";

const { t } = useI18n();
const auth = useAdminAuthStore();
const api = useApi();
const route = useRoute();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useReleaseTree();
const nodeId = ref("");
const itemId = ref("");
const sectionId = ref("");
const preview = ref(false);
const live = reactive({
  open: false,
  row: null as Row | null,
  url: "",
  day: "",
  time: "",
  minutes: 60 as number | null,
});
const liveSnapshot = () => JSON.stringify([live.url, live.day, live.time, live.minutes]);
const initial = ref("");
const discard = useUnsaved(() => live.open && initial.value !== liveSnapshot());
const liveDialog = computed({
  get: () => live.open,
  set: (value) => {
    if (value || (!busy.value && discard())) live.open = value;
  },
});

// Terms are the parts with subjects, and the last level of the plan.
const terms = computed(() => {
  const nodes = data.value?.nodes ?? [];
  return nodes.filter((node) => node.items.length || !nodes.some((row) => row.parentId === node.id));
});
const stages = computed(() =>
  (data.value?.nodes ?? []).filter((node) => !node.parentId && terms.value.some((row) => stageOf(row) === node.id)),
);
const stageTerms = computed(() => terms.value.filter((node) => stageOf(node) === stageId.value));
// A new stage starts at its newest open term.
const stageId = computed({
  get: () => (term.value ? stageOf(term.value) : undefined),
  set: (id) => (nodeId.value = newest(terms.value.filter((node) => stageOf(node) === id))?.id ?? ""),
});
const term = computed(() => terms.value.find((node) => node.id === nodeId.value));

// Each term has its lessons, quizzes and books in their own tab.
type Kind = "lessons" | "quizzes" | "books";
const kind = ref<Kind>("lessons");
const rowType = computed(() => (kind.value === "quizzes" ? "exam" : "lesson"));
const rowsOf = (row: Item, type: Row["type"]) =>
  row.sections.flatMap((section) => section.rows).filter((entry) => entry.type === type);
const itemsOf = (value: Kind) =>
  (term.value?.items ?? []).filter((row) => {
    if (value === "books") return row.type === "reading";
    return row.type === "subject" && (value === "lessons" || rowsOf(row, "exam").length > 0);
  });
const items = computed(() => itemsOf(kind.value));
const tabs = computed(() => {
  const count = (type: Row["type"]) => (term.value?.items ?? []).flatMap((row) => rowsOf(row, type)).length;
  return [
    { value: "lessons" as const, icon: "play", label: t("study.lessons"), count: count("lesson") },
    { value: "quizzes" as const, icon: "clipboard-check", label: t("study.quizzes"), count: count("exam") },
    { value: "books" as const, icon: "book-open", label: t("access.books"), count: itemsOf("books").length },
  ];
});
const item = computed(() => items.value.find((row) => row.id === itemId.value) ?? items.value[0]);
const sections = computed(() =>
  (item.value?.sections ?? [])
    .map((section) => ({ ...section, rows: section.rows.filter((row) => row.type === rowType.value) }))
    .filter((section) => kind.value === "lessons" || section.rows.length),
);

function openCount(row: Item) {
  if (row.type === "reading") return t(`admin.releases.${isOpen(row) ? "open" : "hidden"}`);
  const rows = rowsOf(row, rowType.value);
  return t("admin.releases.of", { open: num(rows.filter(isOpen).length), total: num(rows.length) });
}
const selected = computed(() => item.value?.sections.find((row) => row.id === sectionId.value));
const ready = (row: Row) => row.ready && row.status === "hidden";
const toOpen = computed(() => selected.value?.rows.filter(ready) ?? []);
const skipped = computed(() => selected.value?.rows.filter((row) => !row.ready && row.status === "hidden") ?? []);
const finished = computed(() => data.value?.cohort.status === "finished");

// The top part of the plan that holds this one.
function stageOf(node: Node): string {
  const parent = data.value?.nodes.find((row) => row.id === node.parentId);
  return parent ? stageOf(parent) : node.id;
}

// The term opened last, else the first one with subjects.
function newest(list: Node[]) {
  const opened = list.filter(isOpen).sort((a, b) => (b.openedAt ?? "").localeCompare(a.openedAt ?? ""));
  return opened[0] ?? list.find((node) => node.items.length) ?? list[0];
}

const isOpen = (row: Release) => row.status !== "hidden";
const opened = (section: Section) => section.rows.filter(isOpen).length;

// Start at the asked subject, else at the newest open term.
watch(
  [data, () => route.query.item],
  ([value, wanted], [old, previous]) => {
    if (!value || (old?.cohort.id === value.cohort.id && wanted === previous && term.value)) return;
    const asked = terms.value.find((node) => node.items.some((row) => row.id === wanted));
    nodeId.value = (asked ?? newest(terms.value))?.id ?? "";
    itemId.value = asked ? String(wanted) : "";
    if (asked?.items.find((row) => row.id === wanted)?.type === "reading") kind.value = "books";
  },
  { immediate: true },
);
watch(
  () => auth.cohortId,
  () => {
    live.open = false;
    preview.value = false;
    review.value = null;
  },
);
// Open the section where the group is now.
watch(
  [() => item.value?.id, () => route.query.lesson, kind],
  () => {
    const list = sections.value;
    const asked = list.find((section) => section.rows.some((row) => row.id === route.query.lesson));
    sectionId.value = (asked ?? list.find((section) => opened(section) < section.rows.length) ?? list[0])?.id ?? "";
  },
  { immediate: true },
);

// Another group keeps the same subject in view.
async function chooseGroup(id: string) {
  await navigateTo({ query: { item: item.value?.id } }, { replace: true });
  auth.choose(id);
}

const choices = (row: Row) =>
  (["hidden", "live", "open"] as Status[])
    .filter((value) => row.type === "lesson" || value !== "live")
    .map((value) => ({
      value,
      label: t(`admin.releases.${value}`),
      disabled: value === "open" && !row.ready,
    }));

function rowText(row: Row) {
  if (row.missingLesson) return t("hub.missing");
  if (row.type === "exam" && !row.ready)
    return t(row.published === false ? "access.unpublished" : "admin.releases.no_questions");
  if (row.type === "lesson" && row.status !== "live" && !row.ready) return t("hub.missing");
  if (row.status === "live" && row.liveStartsAt)
    return `${weekday(row.liveStartsAt)} ${monthDate(row.liveStartsAt)}، ${row.liveEndsAt ? t("admin.releases.from_to", { from: clock(row.liveStartsAt), to: clock(row.liveEndsAt) }) : clock(row.liveStartsAt)}`;
  if (row.status === "open")
    return row.openedAt ? t("admin.releases.since", { date: monthDate(row.openedAt) }) : t("admin.releases.open");
  return t("access.ready");
}

type Change = {
  status: Status;
  cascade?: boolean;
  liveUrl?: string | null;
  liveStartsAt?: string;
  liveEndsAt?: string;
};
const review = ref<{ targetType: string; targetId: string; title: string; body: Change; cohortId: string } | null>(
  null,
);
const notify = ref(true);
function ask(targetType: string, targetId: string, title: string, body: Change) {
  if (busy.value || finished.value) return;
  notify.value = body.status !== "hidden";
  review.value = { targetType, targetId, title, body, cohortId: auth.cohortId };
}
async function save(targetType: string, targetId: string, body: Change, cohortId: string) {
  if (finished.value || cohortId !== auth.cohortId || busy.value) return;
  if (
    !(await run(
      () =>
        api.put(`/admin/cohorts/${cohortId}/release`, {
          targetType,
          targetId,
          ...body,
          itemId: item.value?.id,
          notify: notify.value && body.status !== "hidden",
        }),
      t("common.saved"),
    ))
  )
    return;
  review.value = null;
  live.open = false;
  await refresh();
}
async function confirm() {
  const change = review.value;
  if (change) await save(change.targetType, change.targetId, change.body, change.cohortId);
}
const reviewDialog = computed({
  get: () => !!review.value,
  set: (on) => {
    if (!on && !busy.value) review.value = null;
  },
});
const liveLink = computed(() => {
  const value = live.url.trim();
  if (!value) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : "https://" + value);
    return /^https?:$/.test(url.protocol) && url.hostname && url.href.length <= 500 ? url.href : "";
  } catch {
    return "";
  }
});
const startTime = computed(() => (live.day && live.time ? toMoment(live.day, live.time) : null));
const endTime = computed(() =>
  startTime.value && live.minutes ? new Date(Date.parse(startTime.value) + live.minutes * 60000).toISOString() : null,
);
const sameTime = computed(
  () =>
    !!live.row?.liveStartsAt &&
    startTime.value &&
    Date.parse(live.row.liveStartsAt) === Date.parse(startTime.value) &&
    live.row.status === "live",
);
const past = computed(() => !!endTime.value && Date.parse(endTime.value) <= Date.now());

// Going live asks for the link and the time first.
function set(row: Row, status?: Status) {
  if (!status || status === row.status) return;
  if (status === "live") openLive(row);
  else if (status === "hidden" || row.ready) ask(row.type, row.id, row.title, { status });
}

function openLive(row: Row) {
  const times =
    item.value?.sections
      .flatMap((section) => section.rows)
      .map((other) => other.liveStartsAt)
      .filter((value): value is string => !!value)
      .sort() ?? [];
  // A new lesson is planned a week after the last one.
  let start = row.liveStartsAt ?? times.at(-1) ?? null;
  if (start && !row.liveStartsAt) {
    let next = new Date(start).getTime();
    do next += 604_800_000;
    while (next < Date.now());
    start = new Date(next).toISOString();
  }
  const { day, time } = fromMoment(start);
  const minutes =
    row.liveStartsAt && row.liveEndsAt
      ? Math.max(1, Math.round((Date.parse(row.liveEndsAt) - Date.parse(row.liveStartsAt)) / 60000))
      : 60;
  const defaults = fromMoment(new Date(Date.now() + 3_600_000).toISOString());
  Object.assign(live, {
    open: true,
    row,
    url: row.liveUrl ?? "",
    day: day || defaults.day,
    time: time || defaults.time,
    minutes,
  });
  initial.value = liveSnapshot();
  notify.value = true;
}

async function saveLive() {
  if (!startTime.value || !endTime.value || past.value || liveLink.value === "" || !live.row) return;
  if (sameTime.value) notify.value = false;
  await save(
    "lesson",
    live.row.id,
    { status: "live", liveUrl: liveLink.value, liveStartsAt: startTime.value, liveEndsAt: endTime.value },
    auth.cohortId,
  );
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.releases')" :text="$t('admin.releases.text')">
      <UiButton size="md" variant="plain" icon="eye" :disabled="!item" @click="preview = true">
        {{ $t("admin.as_learner") }}
      </UiButton>
    </AdminHead>
    <AdminGroupPicker @change="chooseGroup" />
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <div v-else-if="loading" class="grid gap-6 xl:grid-cols-[330px_minmax(0,1fr)]">
      <UiSkeleton class="h-[496px] rounded-2xl" />
      <UiSkeleton class="h-[572px] rounded-2xl" />
    </div>
    <UiEmpty v-else-if="!term" icon="calendar" :text="$t('admin.releases.empty')" />
    <template v-else>
      <AdminTermFilter v-model:stage="stageId" v-model:term="nodeId" :stages="stages" :terms="stageTerms" />
      <UiTabs v-model="kind" class="mb-4 md:mb-5" :tabs="tabs" />
      <div class="grid items-start gap-4 md:gap-6 xl:grid-cols-[330px_minmax(0,1fr)]">
        <AdminCard class="max-xl:order-2 max-xl:hidden" :title="term.name" :text="t(`access.count_${kind}`)">
          <ul class="mt-3">
            <li v-for="row in items" :key="row.id">
              <button
                type="button"
                class="flex min-h-[43px] w-full items-center gap-3 rounded-[10px] px-3 py-1.5 text-start"
                :class="row.id === item?.id ? 'bg-wash' : 'hover:bg-wash/60'"
                :aria-pressed="row.id === item?.id"
                @click="itemId = row.id"
              >
                <UiSubjectIcon size="small" :subject="row.type === 'reading' ? { ...row, icon: 'book' } : row" />
                <b class="flex-1 text-[14px] font-semibold leading-5">
                  {{ row.title }}
                  <span v-if="row.book" class="block text-[13px] font-normal text-mut">{{ row.book }}</span>
                </b>
                <span class="text-[12.5px] text-mut">{{ openCount(row) }}</span>
              </button>
            </li>
          </ul>
        </AdminCard>
        <div class="min-w-0 space-y-4 max-xl:order-1">
          <UiSelect
            v-if="items.length"
            :model-value="item?.id"
            small
            class="xl:hidden"
            :label="t('admin.subject')"
            :options="items.map((row) => ({ value: row.id, label: [row.title, row.book].filter(Boolean).join(' · ') }))"
            @update:model-value="itemId = String($event)"
          />
          <p
            v-if="term.status === 'hidden'"
            class="flex items-center gap-3 rounded-[10px] bg-goldbg px-3.5 py-2.5 text-[14px]"
          >
            <span class="flex-1">{{ $t("admin.releases.term_hidden", { term: term.name }) }}</span>
            <UiButton
              size="sm"
              variant="plain"
              :loading="busy"
              :disabled="finished"
              @click="ask('node', term.id, term.name, { status: 'open' })"
            >
              {{ $t("admin.releases.open_term") }}
            </UiButton>
          </p>
          <p v-if="finished" class="rounded-[10px] bg-goldbg px-3.5 py-3 text-[14px]">
            {{ $t("errors.cohort_finished") }}
          </p>
          <AdminCard v-if="item" flush>
            <header class="flex flex-wrap items-center gap-3 px-4 py-3.5 md:px-6">
              <UiSubjectIcon :subject="item.type === 'reading' ? { ...item, icon: 'book' } : item" />
              <div class="min-w-0 flex-1 max-md:min-w-[75%]">
                <h2 class="text-[18px] font-bold leading-8">{{ item.title }}</h2>
                <p class="flex items-center gap-1.5 text-[14px] font-semibold text-acc">
                  <Icon name="lucide:users" class="shrink-0" />
                  {{ t("access.forGroup", { group: auth.cohort?.name }) }}
                </p>
              </div>
              <UiButton
                v-if="kind === 'lessons' && selected"
                size="sm"
                variant="plain"
                :disabled="finished || busy || !toOpen.length"
                @click="ask('section', sectionId, selected.title, { status: 'open', cascade: true })"
              >
                {{ t("access.openReady", { count: num(toOpen.length) }) }}
              </UiButton>
              <AdminSegment
                v-else-if="item.type === 'reading'"
                :label="item.title"
                :model-value="item.status"
                :disabled="finished || busy"
                :options="[
                  { value: 'hidden', label: $t('admin.releases.hidden') },
                  { value: 'open', label: $t('admin.releases.open') },
                ]"
                @update:model-value="
                  $event && $event !== item.status && ask('item', item.id, item.title, { status: $event })
                "
              />
              <UiButton
                v-if="auth.can('manager')"
                size="sm"
                variant="plain"
                icon="pencil"
                :to="`/admin/plan?item=${item.id}`"
              >
                {{ t("admin.edit") }}
              </UiButton>
            </header>
            <p v-if="item.uses > 1" class="px-4 pb-3 text-[14px] text-gold md:px-6">
              {{ t("access.shared", { count: num(item.uses) }) }}
            </p>
            <p v-if="item.previewState === 'locked'" class="mx-4 mb-3 rounded-xl bg-goldbg p-3 text-[14px] text-gold">
              {{ t("access.sequence") }}
            </p>
            <section v-for="section in sections" :key="section.id">
              <button
                type="button"
                class="flex min-h-[49px] w-full items-center gap-2 border-t border-line bg-sand px-4 text-start md:px-6"
                :aria-expanded="section.id === sectionId"
                @click="sectionId = section.id === sectionId ? '' : section.id"
              >
                <b class="flex-1 text-[14px] font-semibold">{{ section.title }}</b>
                <span class="text-[14px] text-mut">
                  {{ $t("admin.releases.opened", { open: num(opened(section)), total: num(section.rows.length) }) }}
                </span>
                <Icon
                  name="lucide:chevron-down"
                  class="ms-1 text-[18px] text-mut transition duration-300"
                  :class="section.id === sectionId && 'rotate-180'"
                />
              </button>
              <UiExpand :open="section.id === sectionId">
                <ul>
                  <li
                    v-for="row in section.rows"
                    :key="row.id"
                    class="border-t border-line px-4 py-3.5 md:px-6"
                    :class="row.id === route.query.lesson && 'bg-wash/50'"
                  >
                    <div class="flex flex-col gap-3 md:flex-row md:items-center">
                      <UiVideoCover v-if="row.type === 'lesson'" :video-id="row.videoId" class="w-[104px]" />
                      <div class="min-w-0 flex-1">
                        <h3 class="text-[15px] font-semibold leading-[22px]">
                          {{
                            row.type === "lesson" && row.number
                              ? $t("admin.releases.lesson", { number: num(row.number), title: row.title })
                              : row.title
                          }}
                        </h3>
                        <p
                          class="text-[14px] leading-[22px]"
                          :class="row.ready || row.status === 'live' ? 'text-mut' : 'text-clay'"
                        >
                          {{ rowText(row) }}
                        </p>
                        <NuxtLink
                          v-if="!row.ready && auth.can('manager')"
                          class="inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-acc hover:underline"
                          :to="
                            row.type === 'lesson' || row.missingLesson
                              ? `/admin/plan?item=${item.id}&lesson=${row.missingLesson ?? row.id}`
                              : `/admin/exams/${row.id}`
                          "
                        >
                          {{ t(row.type === "lesson" || row.missingLesson ? "access.fix" : "access.fixQuiz") }}
                          <Icon name="lucide:chevron-left" />
                        </NuxtLink>
                      </div>
                      <AdminSegment
                        :model-value="row.status"
                        :options="choices(row)"
                        :disabled="finished || busy"
                        :label="row.title"
                        class="max-md:w-full md:w-auto"
                        @update:model-value="set(row, $event)"
                      />
                    </div>
                    <p
                      v-if="row.status === 'live'"
                      class="mt-3.5 flex h-[39px] items-center gap-3 rounded-[10px] bg-wash px-3.5 text-[14px]"
                    >
                      <Icon name="lucide:video" class="text-[18px] text-acc" />
                      <span
                        class="min-w-0 flex-1 truncate text-right font-semibold"
                        :dir="row.liveUrl ? 'ltr' : undefined"
                      >
                        {{ row.liveUrl?.replace(/^https?:\/\//, "") ?? $t("admin.releases.no_link") }}
                      </span>
                      <button
                        type="button"
                        class="font-semibold text-acc hover:underline"
                        :disabled="finished || busy"
                        @click="openLive(row)"
                      >
                        {{ $t(row.liveUrl ? "admin.change" : "admin.overview.fix.no_link") }}
                      </button>
                    </p>
                  </li>
                </ul>
              </UiExpand>
            </section>
            <UiEmpty
              v-if="kind === 'lessons' && !sections.length"
              icon="book-open"
              :text="$t('admin.releases.no_sections')"
            >
              <UiButton v-if="auth.can('manager')" size="md" icon="plus" :to="`/admin/plan?item=${item.id}&add=lesson`">
                {{ t("desk.newLesson") }}
              </UiButton>
            </UiEmpty>
          </AdminCard>
          <UiEmpty v-else icon="book-open" :text="t(`access.empty_${kind}`)" />
        </div>
      </div>
    </template>

    <UiDialog
      v-model="liveDialog"
      :title="$t('admin.releases.live_title')"
      :text="t('access.for', { title: live.row?.title, group: auth.cohort?.name })"
    >
      <form @submit.prevent="saveLive">
        <UiInput
          v-model="live.url"
          small
          ltr
          icon="link"
          :label="$t('admin.releases.link')"
          :maxlength="500"
          :error="liveLink === '' ? t('access.badLink') : null"
          :help="!live.url.trim() ? t('access.linkLater') : undefined"
          placeholder="https://"
        />
        <div class="mt-4 grid gap-2.5 sm:grid-cols-3">
          <UiDate v-model="live.day" small :min="localDay()" :label="$t('admin.day')" />
          <UiDate v-model="live.time" small time :label="$t('admin.time')" />
          <UiInput v-model="live.minutes" small type="number" :max="1440" :label="t('admin.minutes')" />
        </div>
        <p v-if="past" role="alert" class="mt-2 text-[14px] text-clay">{{ t("access.past") }}</p>
        <p v-else-if="startTime && endTime" class="mt-2 text-[14px] text-mut">
          {{ t("access.time", { start: clockLong(startTime), end: clockLong(endTime) }) }}
        </p>
        <p class="mt-4 flex items-center gap-3 rounded-[10px] bg-wash px-3.5 py-3 text-[14.5px] leading-6">
          <Icon name="lucide:video" class="shrink-0 text-[19px] text-acc" />
          {{ $t("admin.releases.live_note") }}
        </p>
        <p v-if="sameTime" class="mt-4 text-[14px] text-mut">{{ t("access.noRepeat") }}</p>
        <label v-else class="mt-4 flex items-center gap-2 text-[15px]">
          <UiSwitch v-model="notify" small :label="t('guide.notify')" />
          {{ t("guide.notify") }}
        </label>
        <div class="mt-4 grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" :disabled="!endTime || past || liveLink === ''" :loading="busy">
            {{ $t("common.save") }}
          </UiButton>
          <UiButton size="form" variant="plain" @click="liveDialog = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
    <UiDialog
      v-model="reviewDialog"
      :title="t(review?.body.status === 'hidden' ? 'access.hide' : 'access.open')"
      :text="t('access.for', { title: review?.title, group: auth.cohort?.name })"
    >
      <div v-if="review" class="space-y-4 text-[15px]">
        <p v-if="review.body.status === 'hidden'">{{ t("access.hideHelp") }}</p>
        <template v-else>
          <p>{{ t("access.parents") }}</p>
          <div v-if="review.body.cascade" class="rounded-xl bg-wash p-3">
            <p class="font-semibold">{{ t("access.openReady", { count: num(toOpen.length) }) }}</p>
            <ul class="mt-2 max-h-44 list-inside list-disc overflow-y-auto">
              <li v-for="row in toOpen" :key="row.id">{{ row.title }}</li>
            </ul>
            <p v-if="skipped.length" class="mt-2 text-clay">{{ t("access.skip", { count: num(skipped.length) }) }}</p>
          </div>
          <label class="flex items-center gap-2">
            <UiSwitch v-model="notify" small :label="t('guide.notify')" />
            {{ t("guide.notify") }}
          </label>
          <p v-if="!notify" class="text-[14px] text-mut">{{ t("access.silent") }}</p>
        </template>
        <p v-if="item && item.uses > 1 && review.targetType !== 'node'" class="text-gold">
          {{ t("access.shared", { count: num(item.uses) }) }}
        </p>
        <div class="flex gap-2">
          <UiButton
            size="form"
            :variant="review.body.status === 'hidden' ? 'danger' : 'main'"
            :loading="busy"
            @click="confirm"
          >
            {{ t(review.body.status === "hidden" ? "access.hideFor" : "access.openFor", { group: auth.cohort?.name }) }}
          </UiButton>
          <UiButton size="form" variant="plain" :disabled="busy" @click="reviewDialog = false">
            {{ t("admin.cancel") }}
          </UiButton>
        </div>
      </div>
    </UiDialog>
    <UiDialog
      v-model="preview"
      wide
      :title="$t('admin.as_learner')"
      :text="t('access.preview', { group: auth.cohort?.name })"
    >
      <AdminSubjectPreview v-if="item && preview" :subject="item" :sections="item.sections" />
      <p v-if="item && item.previewState !== 'open'" class="mt-3 rounded-xl bg-goldbg p-3 text-[15px] text-gold">
        {{ t(item.previewState === "locked" ? "access.sequence" : "state.not_opened") }}
      </p>
    </UiDialog>
  </div>
</template>
