<!-- <MotivationHero :quotes="quotes" :today="id" @seen="mark" @share="shareQuote"> chips </MotivationHero> → night sky with one large quote that changes by itself -->
<script setup lang="ts">
import type { Quote } from "~~/shared/types/study";

const { quotes, today } = defineProps<{ quotes: Quote[]; today?: string; loading?: boolean }>();
const emit = defineEmits<{ seen: [quote: Quote]; share: [quote: Quote] }>();
const index = ref(0);
const stopped = ref(false);
const calm = usePreferredReducedMotion();
const quote = computed(() => quotes[index.value] ?? null);
// A short verse is written larger than a long one.
const size = computed(() => {
  const length = quote.value?.arabic?.length ?? 0;
  if (length < 45) return "text-[38px] md:text-[60px] xl:text-[70px]";
  if (length < 90) return "text-[31px] md:text-[48px] xl:text-[56px]";
  return "text-[25px] md:text-[38px] xl:text-[44px]";
});

const go = (step: number) => (index.value = (index.value + step + quotes.length) % quotes.length);
watch(quote, (value) => value && import.meta.client && emit("seen", value), { immediate: true });
</script>

<template>
  <section class="group/hero relative isolate -mt-[78px] md:-mt-[92px] xl:-mt-[100px]">
    <div
      class="absolute inset-0 -z-10 overflow-hidden bg-[#1f3046] [mask-image:linear-gradient(#000_calc(100%-110px),transparent)]"
      aria-hidden="true"
    >
      <picture v-for="mode in ['', '_dark']" :key="mode">
        <source media="(width < 768px)" :srcset="`/art/hero_m${mode}.svg`" />
        <img
          :src="`/art/hero${mode}.svg`"
          alt=""
          class="absolute inset-0 size-full max-w-none object-cover object-bottom"
          :class="mode ? 'hidden dark:block' : 'dark:hidden'"
        />
      </picture>
      <div class="absolute inset-0 bg-[radial-gradient(75%_65%_at_50%_42%,rgb(12_24_40/.72),rgb(12_24_40/.25))]" />
    </div>
    <div
      class="wrap flex min-h-[680px] flex-col items-center pb-28 pt-[110px] text-center text-white md:min-h-[760px] md:pb-32 md:pt-[140px]"
    >
      <UiSkeleton v-if="loading" class="my-auto h-[300px] w-full max-w-[820px] !rounded-[26px] opacity-20" />
      <template v-else-if="quote">
        <p class="flex items-center gap-2 text-[15px] font-semibold text-[#e6ecf2] md:text-[17px]">
          <UiStar :size="16" halo />
          {{ $t(quote.id === today ? "motivation.today" : "motivation.quote") }}
        </p>
        <Transition name="verse" mode="out-in">
          <blockquote :key="quote.id" class="my-auto max-w-[1000px] py-6">
            <p v-if="quote.arabic" class="font-quran leading-[1.8]" :class="size" lang="ar">{{ quote.arabic }}</p>
            <p class="mx-auto mt-4 max-w-[760px] text-h3 font-bold" :class="!quote.arabic && 'md:!text-h1'">
              {{ quote.text }}
            </p>
            <footer v-if="quote.source || quote.author" class="mt-3 text-[15px] text-[#d5dfea] md:text-[17px]">
              {{ quote.source || quote.author }}
            </footer>
          </blockquote>
        </Transition>
        <div class="flex items-center gap-2.5">
          <template v-if="quotes.length > 1">
            <button type="button" class="hero-button" :aria-label="$t('motivation.previous')" @click="go(-1)">
              <Icon name="lucide:chevron-right" />
            </button>
            <button type="button" class="hero-button" :aria-label="$t('motivation.next')" @click="go(1)">
              <Icon name="lucide:chevron-left" />
            </button>
            <button
              v-if="calm !== 'reduce'"
              type="button"
              class="hero-button"
              :aria-label="$t(stopped ? 'study.play' : 'motivation.pause')"
              @click="stopped = !stopped"
            >
              <Icon :name="stopped ? 'lucide:play' : 'lucide:pause'" />
            </button>
          </template>
          <button type="button" class="hero-button" :aria-label="$t('common.share')" @click="emit('share', quote)">
            <Icon name="lucide:share-2" />
          </button>
        </div>
        <div v-if="quotes.length > 1" class="mt-5 flex gap-1.5" aria-hidden="true">
          <span
            v-for="(row, i) in quotes"
            :key="row.id"
            class="h-1 overflow-hidden rounded-full bg-white/30 transition-[width] duration-500"
            :class="i === index ? 'w-10' : 'w-3'"
          >
            <!-- When the line is full, the next quote comes. -->
            <span
              v-if="i === index"
              class="block h-full rounded-full bg-star"
              :class="[calm !== 'reduce' && 'hero-line', stopped && '[animation-play-state:paused]']"
              @animationend="go(1)"
            />
          </span>
        </div>
      </template>
      <div v-else class="my-auto">
        <UiStar :size="30" halo class="mx-auto" />
        <p class="mt-5 text-h2 font-bold">{{ $t("motivation.none") }}</p>
        <p class="mt-1 text-body text-[#e6ecf2]">{{ $t("motivation.none_text") }}</p>
      </div>
      <div class="mt-7 flex flex-wrap justify-center gap-2.5"><slot /></div>
    </div>
  </section>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.hero-button {
  @apply grid size-12 place-items-center rounded-full glass-dark text-[20px] transition hover:scale-105;
}
.hero-line {
  animation: fill 10s linear both;
}
.group\/hero:has(blockquote:hover) .hero-line {
  animation-play-state: paused;
}
@keyframes fill {
  from {
    width: 0;
  }
  to {
    width: 100%;
  }
}
.verse-enter-active,
.verse-leave-active {
  transition:
    opacity 0.5s ease,
    transform 0.5s ease,
    filter 0.5s ease;
}
.verse-enter-from {
  opacity: 0;
  transform: translateY(18px);
  filter: blur(6px);
}
.verse-leave-to {
  opacity: 0;
  transform: translateY(-14px);
  filter: blur(6px);
}
</style>
