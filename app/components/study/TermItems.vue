<!-- <StudyTermItems :items="term.items" :base="base" /> → subjects and books of a term, each in its own tab -->
<script setup lang="ts">
import type { ItemView } from "~~/shared/types/study";

const { items } = defineProps<{ items: ItemView[]; base: string }>();
const sections = computed(() => sectionsOf(items).filter((section) => section.items.length));
const chosen = ref<"subject" | "reading">("subject");
const section = computed(() => sections.value.find((row) => row.kind === chosen.value) ?? sections.value[0]);
</script>

<template>
  <div v-if="section">
    <div class="mb-4 flex gap-1.5 rounded-xl bg-wash p-1.5 md:mb-5 md:w-fit" role="tablist">
      <button
        v-for="row in sections"
        :key="row.kind"
        type="button"
        role="tab"
        class="flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-body font-semibold transition md:px-7"
        :class="row.kind === section.kind ? 'bg-card text-acc shadow-sm' : 'text-mut hover:text-acc'"
        :aria-selected="row.kind === section.kind"
        @click="chosen = row.kind"
      >
        <Icon :name="row.kind === 'reading' ? 'lucide:book-open' : 'lucide:play'" class="text-[19px]" />
        {{ $t(`section.${row.kind}`) }} ({{ num(row.items.length) }})
      </button>
    </div>
    <div :key="section.kind" class="page-in">
      <StudyBooks v-if="section.kind === 'reading'" :books="section.items" :base="base" />
      <StudySubjects v-else :subjects="section.items" :base="base" />
    </div>
  </div>
</template>
