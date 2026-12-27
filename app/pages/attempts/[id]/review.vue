<script setup lang="ts">
interface Review {
  title: string;
  correct: number;
  total: number;
  questions: Array<{
    id: string;
    prompt: string;
    isCorrect: boolean;
    yours: string;
    right: string;
    explanation: string;
  }>;
}

definePageMeta({ layout: "app", middleware: "user-auth" });
const { t } = useI18n();
useHead({ title: () => t("exam.review") });
const id = String(useRoute().params.id);
const { data, error, loading, refresh } = useLoad<Review>(`/attempts/${id}/review`);
</script>

<template>
  <div class="wrap flex flex-col">
    <UiBack :to="`/attempts/${id}/result`">{{ $t("exam.result") }}</UiBack>
    <UiMessage
      v-if="['review_closed', 'results_pending'].includes(apiCode(error))"
      icon="lock"
      small
      :title="$t(`errors.${apiCode(error)}`)"
      class="pt-14"
    >
      <UiButton :to="`/attempts/${id}/result`">{{ $t("exam.result") }}</UiButton>
    </UiMessage>
    <UiLoadError v-else-if="error && !data" :error="error" @retry="refresh()" />
    <div v-else-if="loading || !data" class="space-y-6">
      <UiSkeleton v-for="i in 4" :key="i" class="h-[210px] !rounded-[20px]" />
    </div>
    <template v-else>
      <div class="mb-6 flex items-center justify-between md:mb-[30px]">
        <h1 class="text-h1 font-bold">{{ $t("exam.review") }}</h1>
        <b class="text-[21px] font-semibold text-acc">
          {{ $t("exam.score_of", { correct: num(data.correct), total: num(data.total) }) }}
        </b>
      </div>
      <div class="space-y-5 md:space-y-8">
        <UiCard v-for="(row, i) in data.questions" :key="row.id">
          <div class="flex items-center justify-between">
            <p class="text-body font-semibold text-mut">{{ $t("exam.question", { number: num(i + 1) }) }}</p>
            <UiChip :tone="row.isCorrect ? 'ok' : 'clay'">{{ $t(row.isCorrect ? "exam.right" : "exam.wrong") }}</UiChip>
          </div>
          <h2 class="mb-3 mt-2 text-h3 font-bold">{{ row.prompt }}</h2>
          <p
            class="flex items-center gap-3 rounded-xl px-[18px] py-4 text-body"
            :class="row.isCorrect ? 'bg-greenbg' : 'bg-claybg'"
          >
            <Icon
              :name="row.isCorrect ? 'lucide:check' : 'lucide:circle-alert'"
              class="shrink-0 text-[20px]"
              :class="row.isCorrect ? 'text-green' : 'text-clay'"
            />
            {{ $t("exam.your_answer", { answer: row.yours || $t("exam.not_answered") }) }}
          </p>
          <p v-if="!row.isCorrect" class="mt-3 flex items-center gap-3 rounded-xl bg-greenbg px-[18px] py-4 text-body">
            <Icon name="lucide:check" class="shrink-0 text-[20px] text-green" />
            {{ $t("exam.right_answer", { answer: row.right }) }}
          </p>
          <p v-if="row.explanation" class="mt-3 text-[15px] text-mut">{{ row.explanation }}</p>
        </UiCard>
      </div>
    </template>
  </div>
</template>
