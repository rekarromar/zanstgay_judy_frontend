<script setup lang="ts">
import type { Quote } from "~~/shared/types/study";

definePageMeta({
  layout: "app",
  middleware: "user-auth",
  validate: (route) => ["quote", "short", "video"].includes(String(route.params.kind)),
});
const route = useRoute();
const kind = String(route.params.kind);
const base = `/programs/${route.params.slug}/motivation`;
const { t } = useI18n();
useHead({ title: () => t(`motivation.${kind}s`) });
const api = useApi();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<{ items: Quote[]; next: string | null }>(`${base}?kind=${kind}`);
const playing = ref<Quote | null>(null);
const TONES = ["short", "gold", "clay", "green", "violet"] as const;

async function more() {
  const page = await run(() =>
    api.get<{ items: Quote[]; next: string | null }>(
      `${base}?kind=${kind}&cursor=${encodeURIComponent(data.value!.next!)}`,
    ),
  );
  if (page && data.value) data.value = { items: [...data.value.items, ...page.items], next: page.next };
}
</script>

<template>
  <div class="wrap flex flex-col">
    <UiBack :to="base">{{ $t("tabs.motivation") }}</UiBack>
    <h1 class="mb-7 text-h1 font-bold">{{ $t(`motivation.${kind}s`) }}</h1>
    <UiLoadError v-if="error && !data" :error="error" @retry="refresh()" />
    <div v-else-if="loading" class="grid grid-cols-2 gap-6 md:grid-cols-3">
      <UiSkeleton v-for="i in 6" :key="i" class="h-56 !rounded-2xl" />
    </div>
    <UiEmpty v-else-if="!data?.items.length" icon="sun" :text="$t('motivation.nothing')" />
    <div v-else-if="kind === 'quote'" class="grid gap-5 md:grid-cols-2">
      <UiCard v-for="quote in data.items" :key="quote.id">
        <p class="mb-2 text-[15px] font-semibold text-acc">{{ weekday(quote.day) }}، {{ shortDate(quote.day) }}</p>
        <UiQuote :quote="quote" />
        <p v-if="quote.source" class="mt-1 text-[15px] text-mut">{{ quote.source }}</p>
      </UiCard>
    </div>
    <div v-else-if="kind === 'short'" class="grid grid-cols-2 gap-x-6 gap-y-7 md:grid-cols-3 xl:grid-cols-5">
      <NuxtLink v-for="(short, i) in data.items" :key="short.id" :to="`${base}/shorts/${short.id}`" class="group">
        <UiVideoPoster shape="arch" :tone="TONES[i % 5]" :seconds="short.durationSeconds" class="aspect-[212/372]" />
        <h2 class="mt-3 text-body font-semibold">{{ short.title }}</h2>
      </NuxtLink>
    </div>
    <div v-else class="grid gap-x-6 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
      <button
        v-for="(video, i) in data.items"
        :key="video.id"
        type="button"
        class="group text-start"
        @click="playing = video"
      >
        <UiVideoPoster
          :tone="(['video', 'violet', 'green', 'gold'] as const)[i % 4]"
          :seconds="video.durationSeconds"
          class="aspect-video"
        />
        <h2 class="mt-3 text-h4 font-bold">{{ video.title }}</h2>
      </button>
    </div>
    <UiButton v-if="data?.next" variant="plain" class="mt-8 self-center" :loading="busy" @click="more">
      {{ $t("motivation.more") }}
    </UiButton>
    <MotivationVideoDialog v-model="playing" />
  </div>
</template>
