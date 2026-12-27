<!-- <AdminSearch /> → finds learners and lessons of the group, and questions of the bank -->
<script setup lang="ts">
interface Tree {
  nodes: Array<{
    items: Array<{
      id: string;
      title: string;
      sections: Array<{ rows: Array<{ id: string; title: string; type: string }> }>;
    }>;
  }>;
}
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

// Learners and lessons are loaded once for a group.
let loaded = "";
let local: Hit[] = [];
async function load() {
  if (!auth.cohortId || loaded === auth.cohortId) return;
  const id = auth.cohortId;
  const [members, tree] = await Promise.all([
    api.get<{ rows: Array<{ id: string; name: string; email: string }> }>(`/admin/cohorts/${id}/progress`),
    api.get<Tree>(`/admin/cohorts/${id}/release-tree`),
  ]);
  local = [
    ...members.rows.map((row) => ({
      key: row.id,
      to: `/admin/members/${row.id}`,
      title: row.name,
      text: row.email,
      icon: "user",
    })),
    ...tree.nodes.flatMap((node) =>
      node.items.flatMap((item) =>
        item.sections.flatMap((section) =>
          section.rows.map((row) => ({
            key: row.id,
            to: `/admin/releases?item=${item.id}`,
            title: row.title,
            text: item.title,
            icon: row.type === "exam" ? "clipboard-check" : "play",
          })),
        ),
      ),
    ),
  ];
  loaded = id;
}

// Search again shortly after the last letter.
watchDebounced(
  text,
  async (value) => {
    const word = value.trim();
    open.value = word.length > 1;
    if (!open.value) return;
    busy.value = true;
    try {
      await load();
      const questions = auth.can("manager")
        ? (
            await api.get<{ rows: Array<{ id: string; prompt: string }> }>(
              `/admin/questions?limit=4&q=${encodeURIComponent(word)}`,
            )
          ).rows
        : [];
      if (word !== text.value.trim()) return;
      hits.value = [
        ...local
          .filter((row) => row.title.includes(word) || row.text.toLowerCase().includes(word.toLowerCase()))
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
      hits.value = [];
    } finally {
      busy.value = false;
    }
  },
  { debounce: 250 },
);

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
      @keydown.enter="hits[0] && pick(hits[0])"
    />
    <ul
      v-if="open"
      class="absolute inset-x-0 top-[50px] z-50 max-h-[60dvh] overflow-y-auto rounded-2xl border border-line bg-card p-1.5 shadow-2xl"
    >
      <li v-for="hit in hits" :key="hit.key">
        <button
          type="button"
          class="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-start hover:bg-wash"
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
