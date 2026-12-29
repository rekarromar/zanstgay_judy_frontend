<!-- <StudyQuizzes :quizzes="rows" :empty="$t('study.no_quizzes')" /> → quizzes of a subject or a term in one list -->
<script setup lang="ts">
import { NuxtLink } from "#components";
import type { QuizRow } from "~/utils/lessons";

defineProps<{ quizzes: QuizRow[]; empty: string }>();
const textOf = useRowText();
</script>

<template>
  <UiEmpty v-if="!quizzes.length" icon="clipboard-check" :text="empty" />
  <UiCard v-else flush class="overflow-hidden">
    <ul class="px-2 py-3 md:px-4">
      <li v-for="{ quiz, place, to } in quizzes" :key="quiz.id">
        <component
          :is="to ? NuxtLink : 'div'"
          :to="to"
          class="flex min-h-[76px] items-center gap-4 rounded-2xl px-3 py-2.5"
          :class="to && 'hover:bg-wash/60'"
        >
          <StudyMark :state="rowState(quiz)" exam />
          <span class="min-w-0 flex-1">
            <b class="block text-h4 font-semibold leading-7 [overflow-wrap:anywhere]">{{ quiz.title }}</b>
            <span class="block text-[15px] leading-6 text-mut">{{ place }}، {{ textOf(quiz) }}</span>
          </span>
          <Icon :name="to ? 'lucide:chevron-left' : 'lucide:lock'" class="shrink-0 text-[20px] text-mut" />
        </component>
      </li>
    </ul>
  </UiCard>
</template>
