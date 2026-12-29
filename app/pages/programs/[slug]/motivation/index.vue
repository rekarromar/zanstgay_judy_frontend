<script setup lang="ts">
import type { Motivation, Quote } from "~~/shared/types/study";

definePageMeta({ layout: "app", middleware: "user-auth", overArt: true });
const { t } = useI18n();
useHead({ title: () => t("tabs.motivation") });
const slug = String(useRoute().params.slug);
const base = `/programs/${slug}/motivation`;
const api = useApi();
const share = useShare();
const { run } = useAction();
const { data, error, loading, refresh } = useLoad<Motivation>(base);
const { data: prefs } = useLoad<{ quotePush: boolean; motivationVideoPush: boolean }>("/me/notification-preferences");
const of = (kind: Quote["kind"]) => (data.value?.items ?? []).filter((row) => row.kind === kind);
const reels = computed(() => of("short"));
const videos = computed(() => of("video"));
const quotes = computed(() => of("quote"));

// The quote of today first, then a few that fit on the large place.
const top = computed(() => {
  const today = data.value?.today;
  const others = quotes.value.filter((row) => row.id !== today?.id && (row.arabic ?? row.text).length < 130);
  return [...(today ? [today] : []), ...others].slice(0, 8);
});
const parts = computed(() =>
  [
    { id: "reels", icon: "clapperboard", label: t("motivation.shorts"), count: reels.value.length },
    { id: "videos", icon: "film", label: t("motivation.videos"), count: videos.value.length },
    { id: "quotes", icon: "quote", label: t("motivation.quotes"), count: quotes.value.length },
  ].filter((part) => part.count),
);

// Each item is marked as seen once.
function mark(item: Quote) {
  if (item.seen) return;
  item.seen = true;
  void api.post(`${base}/${item.id}/seen`).catch(() => null);
}

const shareQuote = (quote: Quote) => share([quote.arabic, quote.text, quote.source].filter(Boolean).join("\n"), base);

const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

async function savePref(key: "quotePush" | "motivationVideoPush", value: boolean) {
  prefs.value![key] = value;
  const { quotePush, motivationVideoPush } = prefs.value!;
  const saved = await run(() => api.patch("/me/notification-preferences", { quotePush, motivationVideoPush }));
  if (!saved) prefs.value![key] = !value;
}
</script>

<template>
  <div>
    <MotivationHero :quotes="top" :today="data?.today?.id" :loading="loading" @seen="mark" @share="shareQuote">
      <button
        v-for="part in parts"
        :key="part.id"
        type="button"
        class="flex h-11 items-center gap-2 rounded-full glass-flat px-5 text-[15px] font-semibold transition hover:bg-white/20"
        @click="jump(part.id)"
      >
        <Icon :name="`lucide:${part.icon}`" class="text-[18px] text-star" />
        {{ part.label }}
        <span class="opacity-75">{{ num(part.count) }}</span>
      </button>
    </MotivationHero>

    <UiLoadError v-if="error && !data" class="wrap" :error="error" @retry="refresh()" />
    <template v-if="data">
      <MotivationGallery
        class="mt-2"
        :reels="reels"
        :videos="videos"
        :quotes="quotes"
        :base="base"
        @seen="mark"
        @share="shareQuote"
      />
      <div class="wrap mt-12 space-y-6 md:mt-20">
        <section class="relative isolate overflow-hidden rounded-[26px] px-6 py-12 text-center text-white md:py-20">
          <UiScene class="-z-10" />
          <UiStar :size="30" halo class="mx-auto" />
          <h2 class="mt-5 text-h1 font-bold">{{ $t("motivation.end") }}</h2>
          <p class="mx-auto mt-2 max-w-[560px] text-lead text-[#e6ecf2]">{{ $t("motivation.end_text") }}</p>
          <UiButton class="mt-6" variant="light" icon="book-open" :to="`/programs/${slug}/study`">
            {{ $t("motivation.end_button") }}
          </UiButton>
        </section>
        <UiCard v-if="prefs" tone="sand" class="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div class="flex items-start gap-4">
            <Icon name="lucide:bell" class="mt-3 shrink-0 text-[28px] text-acc" />
            <div>
              <h2 class="text-h4 font-bold leading-7">{{ $t("motivation.push") }}</h2>
              <p class="text-[15px] leading-[27px] text-mut">
                {{ $t("motivation.push_text", { time: clockLong(data.quoteTime) }) }}
              </p>
            </div>
          </div>
          <div class="flex justify-between gap-6">
            <label
              v-for="[key, label] in [
                ['quotePush', 'motivation.quote'],
                ['motivationVideoPush', 'account.video'],
              ] as const"
              :key="key"
              class="flex items-center gap-7 text-[15px] font-semibold"
            >
              {{ $t(label) }}
              <UiSwitch :model-value="prefs[key]" :label="$t(label)" @update:model-value="savePref(key, !!$event)" />
            </label>
          </div>
        </UiCard>
      </div>
    </template>
  </div>
</template>
