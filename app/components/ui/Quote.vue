<!-- <UiQuote :quote="{ arabic, text, source }" /> → verse, meaning, source -->
<script setup lang="ts">
defineProps<{ quote: { arabic?: string | null; text?: string | null; source?: string | null }; big?: boolean }>();
</script>

<template>
  <div>
    <p
      v-if="quote.arabic"
      class="font-quran leading-[1.9]"
      :class="big ? 'text-[30px] md:text-[42px]' : 'text-[27px]'"
      lang="ar"
    >
      {{ quote.arabic }}
    </p>
    <p :class="big ? 'text-lead' : 'mt-1.5 text-body'">{{ quote.text }}</p>
    <p v-if="quote.source && big" class="text-small opacity-80">{{ quote.source }}</p>
  </div>
</template>
