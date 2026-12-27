<!-- <StudyBooks :books="books" :base="base" /> → books to read in a term, with the pages read -->
<script setup lang="ts">
import { NuxtLink } from "#components";
import type { ItemView } from "~~/shared/types/study";

defineProps<{ books: ItemView[]; base: string }>();
const done = (book: ItemView) => (book.passed ? 100 : book.progress * 100);
</script>

<template>
  <div class="grid gap-3 md:grid-cols-2 md:gap-5">
    <component
      :is="book.state === 'open' ? NuxtLink : 'div'"
      v-for="book in books"
      :key="book.id"
      :to="book.state === 'open' ? `${base}/items/${book.id}` : undefined"
      class="flex items-center gap-4 rounded-2xl glass-card p-4 transition md:rounded-[20px] md:p-5"
      :class="book.state === 'open' && 'hover:-translate-y-0.5'"
    >
      <span class="grid size-12 shrink-0 place-items-center rounded-xl bg-wash">
        <Icon name="lucide:book-open" class="text-[22px]" :style="{ color: fieldColor(book.field) }" />
      </span>
      <span class="min-w-0 flex-1">
        <b class="block text-body font-semibold leading-[26px]">{{ book.title }}</b>
        <UiProgressBar :value="done(book)" :color="fieldColor(book.field)" :label="book.title" class="my-2" />
        <span class="block text-[15px] leading-6 text-mut">
          <template v-if="book.passed">{{ $t("study.finished") }}</template>
          <template v-else-if="book.state !== 'open'">{{ $t(`state.${book.state}`) }}</template>
          <template v-else-if="book.pageCount">
            {{ $t("study.pages", { read: num(book.pagesRead), total: num(book.pageCount) }) }}
          </template>
          <template v-else>{{ $t("study.read_book") }}</template>
        </span>
      </span>
    </component>
  </div>
</template>
