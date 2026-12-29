<!-- <AdminSearch /> → finds learners and lessons of the group, and questions of the bank -->
<script setup lang="ts">
import type { PlanNode, PlanItem, PlanLesson } from "~~/shared/types/admin";
import type { ReleaseNode } from "~/composables/useReleaseTree";
const { inline } = defineProps<{ inline?: boolean }>();
interface Hit {
  key: string;
  to: string;
  title: string;
  text: string;
  icon: string;
}

const emit = defineEmits<{ done: [] }>();
const { t } = useI18n();
const api = useApi();
const auth = useAdminAuthStore();
const text = ref("");
const hits = ref<Hit[]>([]);
const open = ref(false);
const busy = ref(false);
const box = ref<HTMLElement | null>(null);
onClickOutside(box, () => (open.value = false));

// Managers can find draft subjects before a group is created. Teachers only see their group.
const scope = computed(() => auth.programId + ":" + auth.cohortId);
const activeIndex = ref(0);
let cached: { key: string; rows: Hit[]; time: number } | undefined;
let sequence = 0;
watch(scope, () => {
  sequence++;
  text.value = "";
  open.value = false;
  hits.value = [];
  cached = undefined;
});
async function content(): Promise<Hit[]> {
  if (auth.can("manager") && auth.programId) {
    const path = "/admin/programs/" + auth.programId;
    const [plan, recordings] = await Promise.all([
      api.get<{ nodes: PlanNode[]; items: PlanItem[] }>(path + "/nodes"),
      api.get<{ lessons: (PlanLesson & { subjectId: string })[] }>(path + "/lessons"),
    ]);
    function location(id: string | null): string {
      const node = plan.nodes.find((entry) => entry.id === id);
      return node ? [node.name, location(node.parentId)].filter(Boolean).join("، ") : "";
    }
    return plan.items.flatMap((item) => {
      const info = [location(item.nodeId), item.teacher, item.sourceTitle].filter(Boolean).join(" · ");
      const to = "/admin/plan?item=" + item.id;
      return [
        { key: item.id, to, title: item.title, text: info, icon: "book-open" },
        ...recordings.lessons
          .filter((lesson) => lesson.subjectId === item.subjectId)
          .map((lesson) => ({
            key: item.id + lesson.id,
            to: to + "&lesson=" + lesson.id,
            title: lesson.title,
            text: item.title + " · " + info,
            icon: "play",
          })),
      ];
    });
  }
  if (!auth.cohortId) return [];
  const tree = await api.get<{ nodes: ReleaseNode[] }>(`/admin/cohorts/${auth.cohortId}/release-tree`);
  return tree.nodes.flatMap((node) =>
    node.items.flatMap((item) => {
      const to = "/admin/releases?item=" + item.id;
      return [
        { key: item.id, to, title: item.title, text: node.name, icon: "book-open" },
        ...item.sections.flatMap((section) =>
          section.rows.map((row) => ({
            key: item.id + row.id,
            to: to + "&lesson=" + row.id,
            title: row.title,
            text: item.title + " · " + node.name,
            icon: row.type === "exam" ? "clipboard-check" : "play",
          })),
        ),
      ];
    }),
  );
}
async function load() {
  const key = scope.value;
  if (cached?.key === key && Date.now() - cached.time < 30_000) return cached.rows;
  const [members, rows] = await Promise.all([
    auth.cohortId
      ? api.get<{ rows: Array<{ id: string; name: string; email: string }> }>(
          `/admin/cohorts/${auth.cohortId}/progress`,
        )
      : null,
    content(),
  ]);
  const result = [
    ...rows,
    ...(members?.rows ?? []).map((row) => ({
      key: row.id,
      to: "/admin/members/" + row.id,
      title: row.name,
      text: row.email,
      icon: "user",
    })),
  ];
  if (scope.value === key) cached = { key, rows: result, time: Date.now() };
  return result;
}
function move(by: number) {
  if (!hits.value.length) return;
  activeIndex.value = (activeIndex.value + by + hits.value.length) % hits.value.length;
  box.value?.querySelectorAll("li button")[activeIndex.value]?.scrollIntoView({ block: "nearest" });
}

// Search again shortly after the last letter.
watchDebounced(
  text,
  async (value) => {
    const request = ++sequence;
    activeIndex.value = 0;
    const word = value.trim();
    open.value = word.length > 1;
    if (!open.value) return;
    busy.value = true;
    try {
      const local = await load();
      if (sequence !== request) return;
      const questions = auth.can("manager")
        ? (
            await api.get<{ rows: Array<{ id: string; prompt: string }> }>(
              `/admin/questions?programId=${auth.programId}&limit=4&q=${encodeURIComponent(word)}`,
            )
          ).rows
        : [];
      if (request !== sequence || word !== text.value.trim()) return;
      hits.value = [
        ...local
          .filter(
            (row) =>
              row.title.toLowerCase().includes(word.toLowerCase()) ||
              row.text.toLowerCase().includes(word.toLowerCase()),
          )
          .sort((a, b) => Number(!a.title.includes(word)) - Number(!b.title.includes(word)))
          .slice(0, 8),
        ...questions.map((row) => ({
          key: row.id,
          to: `/admin/questions/${row.id}`,
          title: row.prompt,
          text: t("admin.menu.questions"),
          icon: "file-text",
        })),
      ];
    } catch {
      if (request === sequence) hits.value = [];
    } finally {
      if (request === sequence) busy.value = false;
    }
  },
  { debounce: 250 },
);

function pickActive() {
  const hit = hits.value[activeIndex.value];
  if (open.value && !busy.value && hit) return pick(hit);
}

function pick(hit: Hit) {
  text.value = "";
  open.value = false;
  emit("done");
  return navigateTo(hit.to);
}
</script>

<template>
  <div ref="box" class="relative w-full" @keydown.esc="open = false">
    <Icon name="lucide:search" class="absolute start-3.5 top-1/2 -translate-y-1/2 text-[18px] text-mut" />
    <input
      v-model="text"
      type="search"
      class="h-[43px] w-full rounded-[10px] border border-field bg-card pe-3 ps-[42px] text-[14px] text-ink outline-none placeholder:text-mut focus:border-acc"
      :placeholder="$t('admin.search')"
      :aria-label="$t('admin.search')"
      @keydown.enter.prevent="pickActive"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
    />
    <ul
      v-if="open"
      :class="inline ? 'mt-2' : 'absolute inset-x-0 top-[50px]'"
      class="z-50 max-h-[60dvh] overflow-y-auto rounded-2xl border border-line bg-card p-1.5 shadow-2xl"
    >
      <li v-for="(hit, i) in hits" :key="hit.key">
        <button
          type="button"
          class="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-start hover:bg-wash"
          :class="activeIndex === i && 'bg-wash'"
          @click="pick(hit)"
        >
          <Icon :name="`lucide:${hit.icon}`" class="shrink-0 text-[18px] text-acc" />
          <span class="min-w-0">
            <b class="block truncate text-[14px] font-semibold leading-6">{{ hit.title }}</b>
            <span class="block truncate text-[12.5px] leading-5 text-mut">{{ hit.text }}</span>
          </span>
        </button>
      </li>
      <li v-if="!hits.length" class="px-3 py-3 text-[14px] text-mut">
        {{ $t(busy ? "admin.searching" : "admin.nothing_found") }}
      </li>
    </ul>
  </div>
</template>
