<script setup lang="ts">
definePageMeta({ layout: "app", middleware: "user-auth" });
interface Row {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

const { t } = useI18n();
useHead({ title: () => t("notifications.title") });
const api = useApi();
const auth = useUserAuthStore();
const { run } = useAction();
const { data, error, loading, refresh } = useLoad<Row[]>("/me/notifications");
const groups = computed(() => {
  const rows = data.value ?? [];
  return [
    { key: "today", rows: rows.filter((row) => daysUntil(row.createdAt) >= 0) },
    { key: "before", rows: rows.filter((row) => daysUntil(row.createdAt) < 0) },
  ].filter((group) => group.rows.length);
});
const ICONS: Record<string, string> = {
  live: "video",
  opened: "book-open",
  lesson: "book-open",
  result: "award",
  certificate: "award",
  motivation: "play",
  request: "check",
  message: "mail",
  exam: "file-text",
};

// Mark some or all as read; the number in the header follows.
async function read(ids?: string[]) {
  await run(() => api.post("/me/notifications/read", ids ? { ids } : {}));
  data.value?.forEach((row) => (!ids || ids.includes(row.id)) && (row.read = true));
  if (auth.user) auth.user.unread = ids ? Math.max(0, auth.user.unread - ids.length) : 0;
}

async function open(row: Row) {
  if (!row.read) await read([row.id]);
  if (row.link) await navigateTo(row.link.replace(/^https?:\/\/[^/]+/, ""));
}
</script>

<template>
  <div class="wrap">
    <div class="mb-6 flex items-center justify-between gap-4 md:mb-[34px]">
      <h1 class="text-h1 font-bold">{{ $t("notifications.title") }}</h1>
      <button
        v-if="data?.some((row) => !row.read)"
        type="button"
        class="text-[15px] font-semibold text-acc hover:underline"
        @click="read()"
      >
        {{ $t("notifications.read_all") }}
      </button>
    </div>
    <UiLoadError v-if="error && !data" :error="error" @retry="refresh()" />
    <UiCard v-else-if="loading" class="space-y-6">
      <div v-for="i in 4" :key="i" class="flex gap-4">
        <UiSkeleton class="size-[46px] !rounded-full" />
        <div class="flex-1 space-y-3">
          <UiSkeleton class="h-4 w-1/3" />
          <UiSkeleton class="h-3 w-1/2" />
        </div>
      </div>
    </UiCard>
    <UiMessage
      v-else-if="!groups.length"
      icon="bell"
      small
      :title="$t('notifications.empty')"
      :text="$t('notifications.empty_text')"
      class="pt-10 md:pt-[60px]"
    />
    <div v-else class="space-y-6 md:space-y-8">
      <UiCard v-for="group in groups" :key="group.key">
        <h2 class="text-h3 font-bold">{{ $t(`notifications.${group.key}`) }}</h2>
        <button
          v-for="row in group.rows"
          :key="row.id"
          type="button"
          class="flex w-full items-center gap-4 border-b border-line py-[17px] text-start last:border-0 last:pb-1"
          @click="open(row)"
        >
          <span
            class="grid size-[46px] shrink-0 place-items-center rounded-full"
            :class="row.read ? 'bg-sand text-mut' : 'bg-pri text-white'"
          >
            <Icon :name="`lucide:${ICONS[row.type] ?? 'bell'}`" class="text-[21px]" />
          </span>
          <span class="min-w-0 flex-1">
            <b class="block text-body font-semibold leading-[27px]">{{ row.title }}</b>
            <span class="block text-[15px] leading-[27px] text-mut">{{ row.body }}</span>
          </span>
          <span class="shrink-0 text-[15px] text-mut">
            {{ group.key === "today" ? clock(row.createdAt) : dayName(row.createdAt) }}
          </span>
        </button>
      </UiCard>
    </div>
  </div>
</template>
