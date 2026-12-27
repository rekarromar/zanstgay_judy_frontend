<!-- <StudySubjects :subjects="subjects" :base="base" /> → cards of the subjects of a term, filled by progress -->
<script setup lang="ts">
import { NuxtLink } from "#components";
import type { ItemView } from "~~/shared/types/study";

defineProps<{ subjects: ItemView[]; base: string }>();
</script>

<template>
  <div class="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 2xl:grid-cols-4">
    <component
      :is="item.state === 'open' ? NuxtLink : 'div'"
      v-for="item in subjects"
      :key="item.id"
      :to="item.state === 'open' ? `${base}/items/${item.id}` : undefined"
      :class="item.state === 'open' && 'hover:-translate-y-0.5'"
      class="flex flex-col items-center rounded-2xl glass-card px-2 pb-3.5 pt-4 text-center transition md:rounded-[20px] md:px-3 md:pb-[22px] md:pt-[22px]"
    >
      <UiArch :value="item.passed ? 1 : item.progress" :color="fieldColor(item.field)" class="w-[60px] md:w-[74px]">
        <UiSubjectIcon :subject="item" class="mt-3 !rounded-full max-md:!size-9" />
      </UiArch>
      <h3 class="mt-3 text-[15px] font-semibold leading-6 md:mt-2">{{ item.title }}</h3>
      <p class="mt-2 text-[15px] leading-6 text-mut">
        {{
          item.passed
            ? $t("study.finished")
            : item.state !== "open"
              ? $t(`state.${item.state}`)
              : $t("study.lessons_of", { done: num(item.lessonsDone), total: num(item.lessonsTotal) })
        }}
      </p>
    </component>
  </div>
</template>
