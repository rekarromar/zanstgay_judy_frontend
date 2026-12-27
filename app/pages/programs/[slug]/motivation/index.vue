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
const playing = ref<Quote | null>(null);
const picked = ref<Quote | null>(null);
const shown = computed(() => picked.value ?? data.value?.today ?? null);
const TONES = ["short", "gold", "clay", "green", "violet"] as const;
const SMALL_TONES = ["violet", "green", "gold"] as const;

// A quote or video counts as seen once it is on the screen.
watch(
  shown,
  (quote) =>
    quote &&
    !quote.seen &&
    import.meta.client &&
    api
      .post(`${base}/${quote.id}/seen`)
      .then(() => (quote.seen = true))
      .catch(() => null),
  { immediate: true },
);

function play(video: Quote) {
  playing.value = video;
  if (!video.seen)
    void api
      .post(`${base}/${video.id}/seen`)
      .then(() => (video.seen = true))
      .catch(() => null);
}

async function savePref(key: "quotePush" | "motivationVideoPush", value: boolean) {
  prefs.value![key] = value;
  if (
    !(await run(() =>
      api.patch("/me/notification-preferences", {
        quotePush: prefs.value!.quotePush,
        motivationVideoPush: prefs.value!.motivationVideoPush,
      }),
    ))
  )
    prefs.value![key] = !value;
}
</script>

<template>
  <div>
    <section class="relative -mt-[78px] h-[800px] md:-mt-[92px] md:h-[790px] xl:-mt-[100px] xl:h-[840px]">
      <div
        class="absolute inset-0 -z-[5] overflow-hidden bg-[#1f3046] [mask-image:linear-gradient(#000_calc(100%-130px),transparent)]"
        aria-hidden="true"
      >
        <picture v-for="mode in ['', '_dark']" :key="mode">
          <source media="(width < 768px)" :srcset="`/art/hero_m${mode}.svg`" />
          <img
            :src="`/art/hero${mode}.svg`"
            alt=""
            class="absolute bottom-0 left-1/2 h-[860px] w-full max-w-none -translate-x-1/2 object-cover object-bottom md:left-0 md:h-[595px] md:w-[max(893px,100%)] md:translate-x-0 xl:h-[960px]"
            :class="mode ? 'hidden dark:block' : 'dark:hidden'"
          />
        </picture>
      </div>
      <div class="wrap pt-[86px] max-md:!px-3.5 md:pt-[130px] xl:pt-[148px]">
        <UiSkeleton v-if="loading" class="h-[294px] !rounded-[26px] opacity-30 md:h-[380px] xl:w-[660px]" />
        <div
          v-else-if="shown"
          class="flex min-h-[294px] flex-col items-center justify-center rounded-[26px] glass-dark shadow-[0_14px_34px_-16px_rgb(0_10_15/.7)] px-5 py-6 text-center text-white md:min-h-[380px] md:w-[540px] md:items-start md:px-9 md:text-start xl:w-[660px] xl:px-11"
        >
          <p class="flex items-center gap-2 text-[15px] font-semibold text-[#e6ecf2]">
            <UiStar :size="14" halo />
            {{
              shown.day === data!.day
                ? $t("motivation.today_of", { day: weekday(shown.day) })
                : $t("motivation.day_of", { day: weekday(shown.day) })
            }}
          </p>
          <p
            v-if="shown.arabic"
            class="mt-4 font-quran text-[33px] leading-[1.9] md:mt-3 md:text-[44px] xl:text-[52px]"
            lang="ar"
          >
            {{ shown.arabic }}
          </p>
          <p
            class="mt-1.5 text-[18px] font-bold leading-8 md:mt-3.5 md:text-h3"
            :class="!shown.arabic && 'mt-5 md:!text-h2'"
          >
            {{ shown.text }}
          </p>
          <p v-if="shown.source || shown.author" class="mt-1.5 md:mt-4 text-[15px] text-[#e6ecf2]">
            {{ shown.source || shown.author }}
          </p>
          <UiButton
            variant="light"
            icon="share-2"
            class="mt-3 md:mt-[19px]"
            @click="share([shown.arabic, shown.text, shown.source].filter(Boolean).join('\n'), base)"
          >
            {{ $t("common.share") }}
          </UiButton>
        </div>
        <div
          v-else
          class="flex min-h-[294px] flex-col items-center justify-center rounded-[26px] glass px-6 text-center text-white xl:w-[660px]"
        >
          <UiStar :size="26" halo />
          <p class="mt-5 text-h3 font-bold">{{ $t("motivation.none") }}</p>
          <p class="mt-1 text-body text-[#e6ecf2]">{{ $t("motivation.none_text") }}</p>
        </div>
      </div>
    </section>

    <div class="wrap">
      <UiLoadError v-if="error && !data" :error="error" @retry="refresh()" />
      <template v-if="data">
        <h2 class="mt-[30px] text-h2 font-bold md:mt-[42px]">{{ $t("motivation.week") }}</h2>
        <div class="mt-3.5 flex justify-between gap-1.5 md:mt-5 md:gap-3">
          <button
            v-for="day in data.week"
            :key="day.day"
            type="button"
            class="relative flex-1 transition enabled:hover:-translate-y-1 xl:max-w-[148px] 2xl:max-w-[180px]"
            :disabled="!day.quote"
            :aria-label="weekday(day.day)"
            @click="picked = day.quote"
          >
            <UiArch
              :width="148"
              :height="214"
              :value="day.day === data.day ? 1 : 0"
              color="var(--pri)"
              :track="day.quote ? 'var(--soft)' : 'var(--wash)'"
              class="w-full max-md:!hidden"
            />
            <UiArch
              :width="44"
              :height="77"
              :value="day.day === data.day ? 1 : 0"
              color="var(--pri)"
              :track="day.quote ? 'var(--soft)' : 'var(--wash)'"
              class="w-full md:!hidden"
            />
            <span
              class="absolute inset-x-1 top-[28px] flex flex-col items-center md:top-[36%] md:-translate-y-[30px] xl:top-[46px] xl:translate-y-0"
              :class="day.day === data.day ? 'text-white' : day.quote ? 'text-ink' : 'text-mut'"
            >
              <UiStar :size="13" :halo="!!day.quote" :color="day.quote ? undefined : 'var(--mut)'" class="md:hidden" />
              <UiStar
                :size="18"
                :halo="!!day.quote"
                :color="day.quote ? undefined : 'var(--mut)'"
                class="hidden md:block"
              />
              <b class="mt-1.5 text-[13px] font-semibold leading-5 md:hidden">{{ weekdayShort(day.day) }}</b>
              <b class="mt-3.5 hidden text-[13px] font-semibold leading-6 md:block xl:text-[15px]">
                {{ weekday(day.day) }}
              </b>
              <span
                class="mt-0.5 hidden px-1.5 text-[13px] leading-[23px] xl:block"
                :class="day.day === data.day ? 'text-white' : 'text-mut'"
              >
                {{ day.quote?.title || (day.day > data.day ? dayName(day.day) : "") }}
              </span>
            </span>
          </button>
        </div>

        <template v-if="data.shorts.length">
          <div class="mt-10 flex items-center justify-between md:mt-[72px]">
            <h2 class="text-h2 font-bold">{{ $t("motivation.shorts") }}</h2>
            <NuxtLink :to="`${base}/short`" class="text-body font-semibold text-acc hover:underline">
              {{ $t("common.all") }}
            </NuxtLink>
          </div>
          <div
            class="mt-3.5 grid grid-cols-2 gap-x-[50px] gap-y-6 md:grid-cols-4 md:gap-x-6 xl:grid-cols-5 xl:gap-x-[25px] 2xl:grid-cols-[repeat(5,minmax(0,270px))] 2xl:justify-between"
          >
            <NuxtLink
              v-for="(short, i) in data.shorts"
              :key="short.id"
              :to="`${base}/shorts/${short.id}`"
              class="group"
              :class="[i > 1 && 'max-md:hidden', i > 3 && 'md:max-xl:hidden']"
            >
              <UiVideoPoster
                shape="arch"
                :tone="TONES[i % 5]"
                :seconds="short.durationSeconds"
                class="aspect-[212/372] max-md:aspect-[150/256]"
              />
              <h3 class="mt-3 text-[15px] font-semibold leading-[26px] xl:text-[17px] xl:leading-[29px]">
                {{ short.title }}
              </h3>
            </NuxtLink>
          </div>
        </template>

        <template v-if="data.videos.length">
          <div class="mt-9 flex items-center justify-between md:mt-[72px]">
            <h2 class="text-h2 font-bold">{{ $t("motivation.videos") }}</h2>
            <NuxtLink :to="`${base}/video`" class="text-body font-semibold text-acc hover:underline">
              {{ $t("common.all") }}
            </NuxtLink>
          </div>
          <div class="mt-3.5 grid gap-x-12 gap-y-5 xl:grid-cols-[minmax(0,680fr)_minmax(0,432fr)]">
            <button type="button" class="group text-start" @click="play(data.videos[0]!)">
              <UiVideoPoster :seconds="data.videos[0]!.durationSeconds" class="aspect-[680/384]" />
              <h3 class="mt-3 text-h3 font-bold md:mt-4">{{ data.videos[0]!.title }}</h3>
            </button>
            <div class="space-y-[18px]">
              <button
                v-for="(video, i) in data.videos.slice(1, 4)"
                :key="video.id"
                type="button"
                class="group flex w-full items-start gap-4 text-start"
                @click="play(video)"
              >
                <UiVideoPoster shape="small" :tone="SMALL_TONES[i]" class="aspect-[192/116] w-32 shrink-0 md:w-48" />
                <span class="pt-3 md:pt-[34px]">
                  <b class="block text-[16px] font-semibold leading-7 md:text-[21px] md:leading-8">{{ video.title }}</b>
                  <span class="text-[15px] text-mut">
                    {{ $t("study.minutes", { minutes: duration(video.durationSeconds) }) }}
                  </span>
                </span>
              </button>
            </div>
          </div>
        </template>

        <UiCard
          v-if="prefs"
          tone="sand"
          class="mt-10 md:mt-[72px] flex flex-col gap-5 md:flex-row md:items-center md:justify-between"
        >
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
      </template>
    </div>
    <MotivationVideoDialog v-model="playing" />
  </div>
</template>
