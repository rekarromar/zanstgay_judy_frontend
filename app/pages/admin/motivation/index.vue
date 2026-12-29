<script setup lang="ts">
import type { MotivationItem } from "~~/shared/types/admin";

const LIMIT = 24;
const TONES = ["violet", "short", "green", "clay", "gold"] as const;
const ICONS = { quote: "quote", video: "film", short: "clapperboard" };
definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.motivation") });
const auth = useAdminAuthStore();
const api = useApi();
const { run, busy } = useAction();
const programId = computed(() => auth.program?.id ?? "");
const { data, error, refresh } = useLoad<{ items: MotivationItem[] }>(() =>
  programId.value ? `/admin/programs/${programId.value}/motivation` : null,
);
const page = ref(1);
const text = ref("");
const found = computed(() =>
  (data.value?.items ?? []).filter((row) =>
    `${row.title ?? ""} ${row.text ?? ""} ${row.source ?? ""}`.includes(text.value.trim()),
  ),
);
const shown = computed(() => found.value.slice((page.value - 1) * LIMIT, page.value * LIMIT));
// A search or a deleted item can leave an empty page.
watch([text, () => found.value.length], () => (page.value = 1));
const dialog = reactive({ open: false, item: null as MotivationItem | null });
const importing = ref(false);
const lines = ref("");
const quotes = computed(() =>
  lines.value
    .split("\n")
    .map((line) => line.split("|").map((part) => part.trim()))
    .filter((row) => row[0])
    .map(([meaning, source, arabic]) => ({ text: meaning!, source: source || null, arabic: arabic || null })),
);

const edit = (item: MotivationItem | null) => Object.assign(dialog, { open: true, item });

function about(row: MotivationItem) {
  const length = row.durationSeconds ? duration(row.durationSeconds) : row.source;
  const seen = row.seen ? t("admin.motivation.seen", { count: num(row.seen) }) : "";
  return [length, seen].filter(Boolean).join("، ");
}

async function send() {
  const done = await run(
    () => api.post("/admin/motivation/items/import", { programId: programId.value, quotes: quotes.value }),
    t("admin.motivation.imported", { count: num(quotes.value.length) }),
  );
  if (!done) return;
  importing.value = false;
  lines.value = "";
  await refresh();
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.motivation')" :text="$t('admin.motivation.text')">
      <UiButton size="md" variant="plain" icon="upload" @click="importing = true">
        {{ $t("admin.motivation.import") }}
      </UiButton>
      <UiButton size="md" icon="plus" @click="edit(null)">{{ $t("admin.motivation.new") }}</UiButton>
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <div v-else-if="!data" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      <UiSkeleton v-for="i in 8" :key="i" class="h-[290px] rounded-2xl" />
    </div>
    <template v-else>
      <UiInput v-model="text" small icon="search" class="mb-5 md:max-w-[380px]" :placeholder="$t('admin.find')" />
      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        <li v-for="(row, i) in shown" :key="row.id">
          <button
            type="button"
            class="group flex h-full w-full flex-col overflow-hidden rounded-2xl glass-card text-start transition hover:-translate-y-1"
            @click="edit(row)"
          >
            <span class="relative isolate grid h-[200px] w-full place-items-center overflow-hidden">
              <UiScene :tone="row.kind === 'quote' ? TONES[i % 5] : 'deep'" class="-z-10 !rounded-none" />
              <span v-if="row.kind === 'quote'" class="px-5 text-center text-white">
                <span v-if="row.arabic" class="line-clamp-3 font-quran text-[23px] leading-[1.8]" lang="ar">
                  {{ row.arabic }}
                </span>
                <span v-else class="line-clamp-4 text-[17px] font-semibold leading-8">{{ row.text }}</span>
              </span>
              <UiVideoCover
                v-else
                :reel="row.kind === 'short'"
                :video-id="row.videoId"
                sharp
                class="!rounded-none"
                :class="row.kind === 'short' ? 'h-full' : 'size-full'"
              />
            </span>
            <span class="flex w-full flex-1 flex-col gap-1.5 px-4 pb-4 pt-3">
              <b class="line-clamp-2 text-[15px] font-semibold leading-6">{{ row.title || row.text }}</b>
              <span class="mt-auto flex items-center gap-2 text-[13px] text-mut">
                <Icon :name="`lucide:${ICONS[row.kind]}`" class="shrink-0 text-[16px] text-acc" />
                <b class="font-semibold text-acc">{{ $t(`admin.motivation.kind.${row.kind}`) }}</b>
                <span class="min-w-0 truncate">{{ about(row) }}</span>
                <UiChip v-if="row.status === 'draft'" small tone="off" class="ms-auto">{{ $t("admin.draft") }}</UiChip>
              </span>
            </span>
          </button>
        </li>
      </ul>
      <UiEmpty v-if="!found.length" icon="sun" :text="$t(text ? 'admin.nothing_found' : 'admin.motivation.empty')" />
      <AdminPager v-if="found.length > LIMIT" v-model="page" class="mt-4" :limit="LIMIT" :total="found.length" />
    </template>

    <AdminMotivationDialog v-model="dialog.open" :item="dialog.item" :program-id="programId" @done="refresh()" />
    <UiDialog v-model="importing" :title="$t('admin.motivation.import')" :text="$t('admin.motivation.import_text')">
      <form class="space-y-4" @submit.prevent="send">
        <UiInput
          v-model="lines"
          small
          :rows="8"
          :label="$t('admin.motivation.kind.quote')"
          :placeholder="$t('admin.motivation.import_hint')"
        />
        <div class="grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" icon="upload" :disabled="!quotes.length" :loading="busy">
            {{ $t("admin.motivation.import_do", { count: num(quotes.length) }) }}
          </UiButton>
          <UiButton size="form" variant="plain" @click="importing = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
