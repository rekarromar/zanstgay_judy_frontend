<!-- <StudyFinal :exam="item.final" :to="link(item.final)" /> → the last exam of a subject, open or locked -->
<script setup lang="ts">
import { NuxtLink } from "#components";
import type { ExamView } from "~~/shared/types/study";

defineProps<{ exam?: ExamView | null; to?: string }>();
</script>

<template>
  <UiEmpty v-if="!exam" icon="award" :text="$t('study.no_final')" />
  <UiCard v-else :tone="to ? 'wash' : 'sand'" as="div">
    <component :is="to ? NuxtLink : 'div'" :to="to" class="flex items-center gap-4">
      <Icon name="lucide:award" class="shrink-0 text-[30px]" :class="to ? 'text-acc' : 'text-mut'" />
      <span class="flex-1">
        <b class="block text-h4 font-bold leading-7">{{ exam.title }}</b>
        <span class="text-[15px] text-mut">
          {{
            exam.score !== null
              ? $t("study.quiz_score", { count: num(exam.questions), score: percent(exam.score) })
              : to
                ? $t("study.questions", { count: num(exam.questions) })
                : $t("study.final_later")
          }}
        </span>
      </span>
      <Icon :name="to ? 'lucide:chevron-left' : 'lucide:lock'" class="text-[22px] text-mut" />
    </component>
  </UiCard>
</template>
