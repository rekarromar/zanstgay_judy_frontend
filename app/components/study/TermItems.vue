<!-- <StudyTermItems :items="term.items" :base="base" /> → subjects, quizzes and books of a term, each in its own tab -->
<script setup lang="ts">
import type { ItemView } from "~~/shared/types/study";

const { t } = useI18n();
const { items, base } = defineProps<{ items: ItemView[]; base: string }>();
const subjects = computed(() => items.filter((item) => item.type === "subject"));
const books = computed(() => items.filter((item) => item.type === "reading"));
const quizzes = computed(() => quizzesOf(base, subjects.value));

const tabs = computed(() => [
  ...(subjects.value.length
    ? [
        { value: "subject", icon: "play", label: t("section.subject"), count: subjects.value.length },
        { value: "quiz", icon: "clipboard-check", label: t("study.quizzes"), count: quizzes.value.length },
      ]
    : []),
  ...(books.value.length
    ? [{ value: "reading", icon: "book-open", label: t("section.reading"), count: books.value.length }]
    : []),
]);
const chosen = ref("subject");
const kind = computed({
  get: () => (tabs.value.find((tab) => tab.value === chosen.value) ?? tabs.value[0])?.value ?? "subject",
  set: (value) => (chosen.value = value),
});
</script>

<template>
  <div v-if="tabs.length">
    <UiTabs v-model="kind" class="mb-4 md:mb-5" :tabs="tabs" />
    <div>
      <StudyBooks v-if="kind === 'reading'" :books="books" :base="base" />
      <StudyQuizzes v-else-if="kind === 'quiz'" :quizzes="quizzes" :empty="$t('study.no_term_quizzes')" />
      <StudySubjects v-else :subjects="subjects" :base="base" />
    </div>
  </div>
</template>
