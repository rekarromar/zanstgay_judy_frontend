<!-- <StudySubjectHero :item="item" :to="link" :lesson="next" /> → subject with its arch, its progress, and the next step -->
<script setup lang="ts">
import type { Item, LessonView, ExamView } from "~~/shared/types/study";

const { item, lesson } = defineProps<{ item: Item; lesson?: LessonView | ExamView; to?: string }>();
const textOf = useRowText();
const color = computed(() => fieldColor(item.field));
const value = computed(() => (item.passed ? 1 : item.progress));
</script>

<template>
  <UiCard flush class="overflow-hidden">
    <div class="flex items-center gap-5 p-5 md:gap-7 md:p-8">
      <UiArch :width="130" :height="160" :value="value" :color="color" class="w-[84px] self-start md:w-[124px]">
        <UiSubjectIcon size="large" :subject="item" class="mt-4 !rounded-full md:!size-[60px] md:!text-[30px]" />
      </UiArch>
      <div class="min-w-0 flex-1">
        <h1 class="text-h2 font-bold md:text-h1">{{ item.title }}</h1>
        <p v-if="item.book" class="text-body text-mut md:text-lead">{{ item.book }}</p>
        <p v-if="item.description" class="mt-2 text-body max-md:hidden">{{ item.description }}</p>
        <div class="mt-3 flex items-center justify-between gap-3 text-body font-semibold">
          <span>{{ $t("study.lessons_done", { done: num(item.lessonsDone), total: num(item.lessonsTotal) }) }}</span>
          <span class="text-acc">{{ percent(value * 100) }}</span>
        </div>
        <UiProgressBar :value="value * 100" :color="color" class="mt-2" :label="item.title" />
      </div>
    </div>
    <div class="flex items-center gap-4 border-t border-line bg-wash/70 px-5 py-4 max-md:flex-wrap md:px-8">
      <Icon
        :name="`lucide:${lesson ? 'map-pin' : item.passed ? 'award' : 'clock'}`"
        class="shrink-0 text-[24px] text-acc"
      />
      <p class="min-w-0 flex-1">
        <span class="block text-[15px] leading-6 text-mut">
          {{ $t(lesson ? "study.next_step" : item.passed ? "study.subject_done" : "study.nothing_now") }}
        </span>
        <b v-if="lesson" class="block text-h4 font-bold leading-7 [overflow-wrap:anywhere]">
          <template v-if="lesson.kind === 'lesson'">
            {{ $t("study.lesson_number", { number: num(lesson.number) }) }}
            <template v-if="lesson.title !== $t('study.lesson_number', { number: num(lesson.number) })">
              · {{ lesson.title }}
            </template>
          </template>
          <template v-else>{{ lesson.title }}</template>
          <span class="text-[15px] font-normal text-mut">، {{ textOf(lesson) }}</span>
        </b>
        <span v-else-if="!item.passed" class="block text-body">{{ $t("study.nothing_open_text") }}</span>
      </p>
      <UiButton v-if="lesson" :to="to" icon-end="chevron-left" class="max-md:w-full">
        {{
          lesson.kind === "exam"
            ? $t(lesson.state === "running" ? "watching.resumeQuiz" : "watching.openExam")
            : lesson.position > 0 && lesson.position < lesson.durationSeconds
              ? $t("study.resume", { time: duration(lesson.position) })
              : $t(item.lessonsDone ? "study.continue" : "study.start")
        }}
      </UiButton>
    </div>
  </UiCard>
</template>
