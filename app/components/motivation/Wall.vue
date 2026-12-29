<!-- <MotivationWall :quotes="quotes" @share="shareQuote" /> → all quotes as cards of different heights and colours -->
<script setup lang="ts">
import type { Quote } from "~~/shared/types/study";

const { quotes } = defineProps<{ quotes: Quote[] }>();
const emit = defineEmits<{ share: [quote: Quote] }>();
const STEP = 18;
const limit = ref(STEP);
// Every second card is a painted one.
const TONES = ["violet", null, "short", null, "green", null, "clay", null, "deep", null, "gold", null] as const;
</script>

<template>
  <section>
    <MotivationTitle icon="quote" :title="$t('motivation.quotes')" :text="$t('motivation.quotes_text')" />
    <ol data-reveal class="mt-6 gap-4 md:columns-2 md:gap-5 xl:columns-3">
      <li v-for="(quote, i) in quotes.slice(0, limit)" :key="quote.id" class="mb-4 break-inside-avoid md:mb-5">
        <figure
          class="relative isolate overflow-hidden rounded-[22px] px-6 pb-5 pt-7 transition duration-300 hover:-translate-y-1"
          :class="TONES[i % 12] ? 'text-white shadow-lg' : 'glass-card'"
        >
          <UiScene v-if="TONES[i % 12]" :tone="TONES[i % 12]!" class="-z-10" />
          <span v-if="TONES[i % 12]" class="absolute inset-0 -z-10 bg-black/25" />
          <blockquote>
            <p
              v-if="quote.arabic"
              class="text-center font-quran leading-[1.95]"
              :class="[
                quote.arabic.length < 60 ? 'text-[31px] md:text-[36px]' : 'text-[25px] md:text-[28px]',
                !TONES[i % 12] && 'text-quran',
              ]"
              lang="ar"
            >
              {{ quote.arabic }}
            </p>
            <p class="mt-3 text-center text-lead font-semibold">{{ quote.text }}</p>
          </blockquote>
          <figcaption class="mt-4 flex items-center justify-between gap-3 text-[14px]">
            <span :class="TONES[i % 12] ? 'text-white/85' : 'text-mut'">{{ quote.source || quote.author }}</span>
            <button
              type="button"
              class="-m-1.5 grid size-10 shrink-0 place-items-center rounded-full text-[18px] transition"
              :class="TONES[i % 12] ? 'hover:bg-white/20' : 'text-acc hover:bg-wash'"
              :aria-label="$t('common.share')"
              @click="emit('share', quote)"
            >
              <Icon name="lucide:share-2" />
            </button>
          </figcaption>
        </figure>
      </li>
    </ol>
    <div v-if="quotes.length > limit" class="mt-4 text-center">
      <UiButton variant="plain" icon="chevron-down" @click="limit += STEP">{{ $t("motivation.more") }}</UiButton>
    </div>
  </section>
</template>
