<script setup lang="ts">
type Status = "hidden" | "open" | "live";
interface Release {
  id: string;
  status: Status;
  openedAt: string | null;
  liveUrl: string | null;
  liveStartsAt: string | null;
  liveEndsAt: string | null;
}
interface Row extends Release {
  type: "lesson" | "exam";
  title: string;
  ready: boolean;
  number?: number;
  videoId?: string | null;
}
interface Section extends Release {
  title: string;
  rows: Row[];
}
interface Item extends Release {
  type: "subject" | "reading";
  title: string;
  field: string;
  icon: string | null;
  total: number;
  open: number;
  sections: Section[];
}
interface Node extends Release {
  parentId: string | null;
  name: string;
  depth: number;
  items: Item[];
}

definePageMeta({ layout: "admin", middleware: "admin-auth", group: true });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.releases") });
const auth = useAdminAuthStore();
const api = useApi();
const route = useRoute();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<{ cohort: { status: string }; nodes: Node[] }>(
  useCohortPath("/release-tree"),
);
const nodeId = ref("");
const itemId = ref("");
const sectionId = ref("");
const preview = ref(false);
const live = reactive({ open: false, row: null as Row | null, url: "", day: "", time: "" });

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
const item = computed(() => term.value?.items.find((row) => row.id === itemId.value));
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
  data,
  (value) => {
    if (!value || term.value) return;
    const asked = terms.value.find((node) => node.items.some((row) => row.id === route.query.item));
    nodeId.value = (asked ?? newest(terms.value))?.id ?? "";
    itemId.value = asked ? String(route.query.item) : "";
  },
  { immediate: true },
);
watch(
  term,
  (value) => {
    if (value && !item.value) itemId.value = value.items[0]?.id ?? "";
  },
  { immediate: true },
);
// Open the section where the group is now.
watch(
  () => item.value?.id,
  () => {
    const sections = item.value?.sections ?? [];
    const asked = sections.find((section) => section.rows.some((row) => row.id === route.query.lesson));
    sectionId.value =
      (asked ?? sections.find((section) => opened(section) < section.rows.length) ?? sections[0])?.id ?? "";
  },
  { immediate: true },
);

const choices = (row: Row) =>
  (["hidden", "live", "open"] as Status[]).map((value) => ({
    value,
    label: t(`admin.releases.${value}`),
    disabled: row.type === "exam" && value === "live",
  }));

function rowText(row: Row) {
  if (row.type === "exam" && !row.ready) return t("admin.releases.no_questions");
  if (row.status === "live" && row.liveStartsAt)
    return `${weekday(row.liveStartsAt)} ${monthDate(row.liveStartsAt)}، ${row.liveEndsAt ? t("admin.releases.from_to", { from: clock(row.liveStartsAt), to: clock(row.liveEndsAt) }) : clock(row.liveStartsAt)}`;
  if (row.status === "open")
    return row.openedAt ? t("admin.releases.since", { date: monthDate(row.openedAt) }) : t("admin.releases.open");
  return t("admin.releases.unseen");
}

async function save(
  targetType: string,
  targetId: string,
  body: { status: Status; cascade?: boolean; liveUrl?: string | null; liveStartsAt?: string; liveEndsAt?: string },
) {
  if (
    !(await run(
      () => api.put(`/admin/cohorts/${auth.cohortId}/release`, { targetType, targetId, ...body }),
      t("common.saved"),
    ))
  )
    return false;
  await refresh();
  return true;
}

// Going live asks for the link and the time first.
function set(row: Row, status?: Status) {
  if (!status || status === row.status) return;
  if (status === "live") openLive(row);
  else return save(row.type, row.id, { status });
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
  Object.assign(live, { open: true, row, url: row.liveUrl ?? "", day: day || localDay(), time: time || "08:30" });
}

async function saveLive() {
  const url = live.url.trim();
  const startsAt = toMoment(live.day, live.time);
  const body = {
    status: "live" as const,
    liveUrl: url ? (/^https?:\/\//i.test(url) ? url : `https://${url}`) : null,
    liveStartsAt: startsAt,
    liveEndsAt: new Date(new Date(startsAt).getTime() + 3_600_000).toISOString(),
  };
  if (await save("lesson", live.row!.id, body)) live.open = false;
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.releases')" :text="$t('admin.releases.text')">
      <UiButton size="md" variant="plain" icon="eye" :disabled="!data" @click="preview = true">
        {{ $t("admin.as_learner") }}
      </UiButton>
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <div v-else-if="loading" class="grid gap-6 xl:grid-cols-[330px_minmax(0,1fr)]">
      <UiSkeleton class="h-[496px] rounded-2xl" />
      <UiSkeleton class="h-[572px] rounded-2xl" />
    </div>
    <UiEmpty v-else-if="!term" icon="calendar" :text="$t('admin.releases.empty')" />
    <template v-else>
      <AdminTermFilter v-model:stage="stageId" v-model:term="nodeId" :stages="stages" :terms="stageTerms" />
      <div class="grid items-start gap-4 md:gap-6 xl:grid-cols-[330px_minmax(0,1fr)]">
        <AdminCard class="max-xl:order-2 max-md:hidden" :title="term.name" :text="$t('admin.releases.count')">
          <section
            v-for="part in sectionsOf(term.items).filter((row) => row.items.length)"
            :key="part.kind"
            class="mt-3"
          >
            <h3 class="px-3 pb-1 text-[13px] font-semibold text-mut">{{ $t(`section.${part.kind}`) }}</h3>
            <ul>
              <li v-for="row in part.items" :key="row.id">
                <button
                  type="button"
                  class="flex min-h-[43px] w-full items-center gap-3 rounded-[10px] px-3 py-1.5 text-start"
                  :class="row.id === itemId ? 'bg-wash' : 'hover:bg-wash/60'"
                  :aria-pressed="row.id === itemId"
                  @click="itemId = row.id"
                >
                  <UiSubjectIcon size="small" :subject="row.type === 'reading' ? { ...row, icon: 'book' } : row" />
                  <b class="flex-1 text-[14px] font-semibold leading-5">{{ row.title }}</b>
                  <span class="text-[12.5px] text-mut">
                    {{
                      row.type === "reading"
                        ? $t(`admin.releases.${isOpen(row) ? "open" : "hidden"}`)
                        : $t("admin.releases.of", { open: num(row.open), total: num(row.total) })
                    }}
                  </span>
                </button>
              </li>
            </ul>
          </section>
        </AdminCard>
        <div class="min-w-0 space-y-4 max-xl:order-1">
          <UiSelect
            v-if="term.items.length"
            v-model="itemId"
            small
            class="md:hidden"
            :options="term.items.map((row) => ({ value: row.id, label: row.title }))"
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
              @click="save('node', term.id, { status: 'open' })"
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
              <h2 class="min-w-0 flex-1 text-[18px] max-md:min-w-[80%] font-bold leading-9">{{ item.title }}</h2>
              <UiButton
                v-if="item.sections.length"
                size="sm"
                variant="plain"
                :disabled="finished || busy || !sectionId"
                @click="save('section', sectionId, { status: 'open', cascade: true })"
              >
                {{ $t("admin.releases.open_all") }}
              </UiButton>
              <AdminSegment
                v-else
                :model-value="item.status"
                :disabled="finished || busy"
                :options="[
                  { value: 'hidden', label: $t('admin.releases.hidden') },
                  { value: 'open', label: $t('admin.releases.open') },
                ]"
                @update:model-value="save('item', item.id, { status: $event! })"
              />
            </header>
            <section v-for="section in item.sections" :key="section.id">
              <button
                type="button"
                class="flex h-[49px] w-full items-center gap-2 border-t border-line bg-sand px-4 text-start md:px-6"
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
                  <li v-for="row in section.rows" :key="row.id" class="border-t border-line px-4 py-3.5 md:px-6">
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
                        <p class="text-[14px] leading-[22px]" :class="row.ready ? 'text-mut' : 'text-clay'">
                          {{ rowText(row) }}
                        </p>
                      </div>
                      <AdminSegment
                        :model-value="row.status"
                        :options="choices(row)"
                        :disabled="finished || busy || !row.ready"
                        :label="row.title"
                        class="max-md:w-full"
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
                      <button type="button" class="font-semibold text-acc hover:underline" @click="openLive(row)">
                        {{ $t(row.liveUrl ? "admin.change" : "admin.overview.fix.no_link") }}
                      </button>
                    </p>
                  </li>
                </ul>
              </UiExpand>
            </section>
            <UiEmpty
              v-if="item.type === 'subject' && !item.sections.length"
              icon="book-open"
              :text="$t('admin.releases.no_sections')"
            />
          </AdminCard>
          <UiEmpty v-else icon="book-open" :text="$t('admin.releases.no_items')" />
        </div>
      </div>
    </template>

    <UiDialog
      v-model="live.open"
      :title="$t('admin.releases.live_title')"
      :text="$t('admin.releases.live_text', { lesson: live.row?.title ?? '' })"
    >
      <form @submit.prevent="saveLive">
        <UiInput v-model="live.url" small ltr icon="link" :label="$t('admin.releases.link')" placeholder="https://" />
        <div class="mt-4 grid grid-cols-2 gap-2.5">
          <UiDate v-model="live.day" small :min="localDay()" :label="$t('admin.day')" />
          <UiDate v-model="live.time" small time :label="$t('admin.time')" />
        </div>
        <p class="mt-4 flex items-center gap-3 rounded-[10px] bg-wash px-3.5 py-3 text-[14.5px] leading-6">
          <Icon name="lucide:video" class="shrink-0 text-[19px] text-acc" />
          {{ $t("admin.releases.live_note") }}
        </p>
        <div class="mt-4 grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" :disabled="!live.day || !live.time" :loading="busy">
            {{ $t("common.save") }}
          </UiButton>
          <UiButton size="form" variant="plain" @click="live.open = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
    <UiDialog v-model="preview" :title="$t('admin.as_learner')" :text="$t('admin.releases.preview')">
      <div v-for="node in terms.filter(isOpen)" :key="node.id" class="mb-4">
        <h3 class="font-bold">{{ node.name }}</h3>
        <div v-for="row in node.items.filter(isOpen)" :key="row.id" class="border-b border-line py-2.5 last:border-0">
          <h4 class="flex items-center gap-2 text-[15px] font-semibold">
            <UiStar :size="14" :color="fieldColor(row.field)" />
            {{ row.title }}
          </h4>
          <p class="ps-[22px] text-[14px] leading-6 text-mut">
            {{
              row.sections
                .flatMap((section) => section.rows)
                .filter(isOpen)
                .map((lesson) => lesson.title)
                .join("، ")
            }}
          </p>
        </div>
      </div>
      <UiEmpty v-if="!terms.some(isOpen)" icon="eye" :text="$t('admin.waiting.nothing_open.text')" />
    </UiDialog>
  </div>
</template>
