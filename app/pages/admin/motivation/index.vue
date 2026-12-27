<script setup lang="ts">
import type { MotivationItem } from "~~/shared/types/admin";

type Kind = "video" | "short" | "quote";
interface Library {
  setting: { quotesEnabled: boolean; quoteTime: string };
  today: string;
  week: Array<{
    day: string;
    post: { id: string; title: string; status: "scheduled" | "sent"; itemId: string } | null;
  }>;
  counts: Partial<Record<Kind, number>>;
  items: MotivationItem[];
}

const LIMIT = 8;
definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.motivation") });
const auth = useAdminAuthStore();
const api = useApi();
const { run, busy } = useAction();
const programId = computed(() => auth.program?.id ?? "");
const kind = ref<Kind>("video");
const { data, error, status, refresh } = useLoad<Library>(() =>
  programId.value ? `/admin/programs/${programId.value}/motivation?kind=${kind.value}` : null,
);
// The old list stays until the next one is here.
const shown = shallowRef(data.value);
watch(data, (value) => value && (shown.value = value));
const large = useMediaQuery("(width >= 768px)");
const page = ref(1);
const text = ref("");
watch([kind, text], () => (page.value = 1));
const tabs = computed(() =>
  (["video", "short", "quote"] as Kind[]).map((value) => ({
    value,
    label: t(`admin.motivation.kind.${value}`),
    count: shown.value?.counts[value] ?? 0,
  })),
);
const found = computed(() =>
  (shown.value?.items ?? []).filter((row) => `${row.title ?? ""} ${row.text ?? ""}`.includes(text.value.trim())),
);
const day = ref("");
const panel = ref<HTMLElement | null>(null);
const dialog = reactive({ open: false, item: null as MotivationItem | null });
const time = reactive({ open: false, value: "08:00", on: true });
const importing = ref(false);
const lines = ref("");
const quotes = computed(() =>
  lines.value
    .split("\n")
    .map((line) => line.split("|").map((part) => part.trim()))
    .filter((row) => row[0])
    .map(([meaning, source, arabic]) => ({ text: meaning!, source: source || null, arabic: arabic || null })),
);
const TONES = ["video", "green", "clay", "gold"] as const;

// Writing a quote is beside the list, on a phone it is a page.
async function writeQuote(value = "") {
  if (!large.value) return navigateTo(`/admin/motivation/new${value ? `?day=${value}` : ""}`);
  day.value = value;
  await nextTick();
  panel.value?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  panel.value?.querySelector("input")?.focus({ preventScroll: true });
}

function about(row: MotivationItem) {
  if (row.kind === "quote" && !row.post) return row.source ?? "";
  const length = row.durationSeconds ? duration(row.durationSeconds) : row.source;
  const sent = !row.post
    ? ""
    : row.post.status === "sent"
      ? t("admin.motivation.seen", { count: num(row.post.seen) })
      : t("admin.motivation.will_send", { day: weekday(row.post.publishAt), time: clock(row.post.publishAt) });
  return [length, sent].filter(Boolean).join("، ");
}

function openTime() {
  Object.assign(time, { open: true, value: shown.value!.setting.quoteTime, on: shown.value!.setting.quotesEnabled });
}

async function saveTime() {
  if (
    !(await run(
      () =>
        api.put(`/admin/programs/${programId.value}/motivation/settings`, {
          quoteTime: time.value,
          quotesEnabled: time.on,
        }),
      t("common.saved"),
    ))
  )
    return;
  time.open = false;
  await refresh();
}

async function send() {
  if (
    !(await run(
      () => api.post("/admin/motivation/items/import", { programId: programId.value, quotes: quotes.value }),
      t("admin.motivation.imported", { count: num(quotes.value.length) }),
    ))
  )
    return;
  importing.value = false;
  lines.value = "";
  kind.value = "quote";
  await refresh();
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.motivation')" :text="$t('admin.motivation.text')">
      <UiButton size="md" variant="plain" icon="video" @click="Object.assign(dialog, { open: true, item: null })">
        {{ $t("admin.motivation.new_video") }}
      </UiButton>
      <UiButton size="md" icon="plus" @click="writeQuote()">{{ $t("admin.motivation.new_quote") }}</UiButton>
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <div v-else-if="!shown" class="space-y-6">
      <UiSkeleton class="h-[256px] rounded-2xl" />
      <UiSkeleton class="h-[418px] rounded-2xl" />
    </div>
    <div v-else class="space-y-4 md:space-y-6">
      <AdminCard
        :title="$t('admin.motivation.week')"
        :text="
          shown.setting.quotesEnabled
            ? $t('admin.motivation.each_day', { time: clockLong(shown.setting.quoteTime) })
            : $t('admin.motivation.off')
        "
      >
        <template #side>
          <UiButton size="sm" variant="plain" icon="clock" @click="openTime">
            {{ $t("admin.motivation.change_time") }}
          </UiButton>
        </template>
        <ul class="mt-2 md:hidden">
          <li
            v-for="row in shown.week"
            :key="row.day"
            class="flex min-h-[46px] items-center gap-3 border-b border-line py-2 text-[14px] leading-6 last:border-0"
          >
            <b class="w-[82px] shrink-0 font-semibold">{{ weekday(row.day) }}</b>
            <span class="min-w-0 flex-1 truncate text-mut">
              {{ row.post?.title ?? (row.day >= shown.today ? $t("admin.motivation.auto") : "—") }}
            </span>
            <Icon v-if="row.post?.status === 'sent'" name="lucide:check" class="text-[17px] text-green" />
            <button
              v-else-if="!row.post && row.day >= shown.today"
              type="button"
              class="font-semibold text-acc"
              @click="writeQuote(row.day)"
            >
              {{ $t("admin.add") }}
            </button>
            <span v-else-if="row.post" class="text-[13px] font-semibold text-acc">
              {{ $t("admin.motivation.scheduled") }}
            </span>
          </li>
        </ul>
        <div
          class="mt-4 flex gap-2.5 overflow-x-auto [scrollbar-width:none] max-xl:-mx-4 max-xl:px-4 max-md:hidden xl:grid xl:grid-cols-7"
        >
          <component
            :is="!row.post && row.day >= shown.today ? 'button' : 'div'"
            v-for="row in shown.week"
            :key="row.day"
            type="button"
            class="flex h-[148px] w-[141px] shrink-0 flex-col rounded-xl px-3.5 py-3 text-start xl:w-auto"
            :class="
              row.day === shown.today
                ? 'bg-pri text-white'
                : row.post
                  ? 'bg-sand'
                  : row.day > shown.today
                    ? 'border border-gold/70 hover:bg-goldbg/40'
                    : 'bg-sand opacity-60'
            "
            @click="!row.post && row.day >= shown.today && writeQuote(row.day)"
          >
            <b class="text-[14px] font-semibold leading-6">{{ weekday(row.day) }}</b>
            <span
              class="mt-0.5 line-clamp-3 flex-1 text-[12.5px] leading-[21px]"
              :class="row.day === shown.today ? 'text-white/85' : 'text-mut'"
            >
              {{ row.post?.title ?? (row.day >= shown.today ? $t("admin.motivation.auto") : "—") }}
            </span>
            <span
              class="text-[13px] font-semibold leading-6"
              :class="row.day === shown.today ? '' : row.post?.status === 'sent' ? 'text-green' : 'text-acc'"
            >
              {{
                row.day === shown.today
                  ? $t("common.today")
                  : row.post
                    ? $t(`admin.motivation.${row.post.status}`)
                    : row.day > shown.today
                      ? $t("admin.add")
                      : ""
              }}
            </span>
          </component>
        </div>
      </AdminCard>
      <div class="grid items-start gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_372px]">
        <AdminCard flush :aria-busy="status === 'pending'">
          <AdminTabs v-model="kind" inside class="px-4 pt-3.5 md:mx-[25px] md:px-0" :tabs="tabs" />
          <div
            v-if="kind === 'quote' || shown.items.length > LIMIT"
            class="flex gap-2 border-b border-line px-4 py-3 md:px-[25px]"
          >
            <UiInput v-model="text" small icon="search" class="flex-1" :placeholder="$t('admin.find')" />
            <UiButton v-if="kind === 'quote'" size="md" variant="plain" icon="upload" @click="importing = true">
              {{ $t("admin.questions.import") }}
            </UiButton>
          </div>
          <ul>
            <li
              v-for="(row, i) in found.slice((page - 1) * LIMIT, page * LIMIT)"
              :key="row.id"
              class="border-b border-line last:border-0"
            >
              <button
                type="button"
                class="flex min-h-[89px] w-full items-center gap-4 px-4 py-3 text-start hover:bg-wash/50 md:px-[25px]"
                @click="Object.assign(dialog, { open: true, item: row })"
              >
                <UiVideoPoster
                  v-if="row.kind !== 'quote'"
                  shape="small"
                  :tone="TONES[((page - 1) * LIMIT + i) % 4]"
                  class="h-[61px] w-[104px] shrink-0 !rounded-[10px] [&>span]:md:!size-7 [&>span]:md:!text-[13px]"
                />
                <span class="min-w-0 flex-1">
                  <b class="block text-[15px] font-semibold leading-6">{{ row.title || row.text }}</b>
                  <span class="block text-[13px] leading-6 text-mut">{{ about(row) }}</span>
                </span>
                <UiChip
                  small
                  class="max-md:hidden"
                  :tone="row.post ? (row.post.status === 'sent' ? 'ok' : 'gold') : 'off'"
                >
                  {{
                    $t(
                      row.post
                        ? `admin.motivation.state_${row.post.status}`
                        : row.status === "draft"
                          ? "admin.draft"
                          : "admin.motivation.unused",
                    )
                  }}
                </UiChip>
                <Icon name="lucide:ellipsis" class="shrink-0 max-md:hidden text-[20px] text-mut" />
              </button>
            </li>
          </ul>
          <UiEmpty
            v-if="!found.length"
            icon="sun"
            :text="$t(text ? 'admin.nothing_found' : 'admin.motivation.empty')"
          />
          <AdminPager v-if="found.length > LIMIT" v-model="page" :limit="LIMIT" :total="found.length" />
        </AdminCard>
        <div v-if="large" ref="panel">
          <AdminCard :title="$t('admin.motivation.new_quote')">
            <AdminQuoteForm
              class="mt-2"
              :program-id="programId"
              :day="day"
              :time="shown.setting.quoteTime"
              @done="
                day = '';
                refresh();
              "
            />
          </AdminCard>
        </div>
      </div>
    </div>

    <AdminMotivationDialog v-model="dialog.open" :item="dialog.item" :program-id="programId" @done="refresh()" />
    <UiDialog v-model="time.open" :title="$t('admin.motivation.change_time')" :text="$t('admin.motivation.time_text')">
      <form class="space-y-4" @submit.prevent="saveTime">
        <p class="flex items-center justify-between text-[15px] font-semibold">
          {{ $t("admin.motivation.on") }}
          <UiSwitch v-model="time.on" small :label="$t('admin.motivation.on')" />
        </p>
        <UiDate v-model="time.value" small time :label="$t('admin.time')" />
        <div class="grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" :disabled="!time.value" :loading="busy">{{ $t("common.save") }}</UiButton>
          <UiButton size="form" variant="plain" @click="time.open = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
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
