<script setup lang="ts">
interface Result {
  id: string;
  slug: string;
  status: string;
  exam: { id: string; title: string };
  parent: { itemId: string | null; nodeId: string | null; title: string };
  result: {
    score: number;
    passed: boolean;
    passPercent: number;
    attemptsLeft: number;
    canRetry: boolean;
    correct: number;
    total: number;
    review: boolean;
    next: { title: string; itemId: string; lessonId: string | null } | null;
  } | null;
}

definePageMeta({ layout: "app", middleware: "user-auth" });
const { t } = useI18n();
const id = String(useRoute().params.id);
const { data, error, loading, refresh } = useLoad<Result>(`/attempts/${id}`);
useHead({ title: () => data.value?.exam.title });
watch(data, (value) => value?.status === "in_progress" && navigateTo(`/attempts/${id}`, { replace: true }), {
  immediate: true,
});

const base = computed(() => `/programs/${data.value?.slug}/study`);
const back = computed(() =>
  data.value?.parent.itemId ? `${base.value}/items/${data.value.parent.itemId}` : `${base.value}/plan`,
);
const text = computed(() => {
  const result = data.value?.result;
  if (!result) return t("exam.waiting_text");
  const ended =
    data.value!.status === "timed_out"
      ? `${t("exam.timed_out")} `
      : data.value!.status === "terminated"
        ? `${t("exam.terminated")} `
        : "";
  if (result.passed)
    return `${ended}${t("exam.right_of", { correct: num(result.correct), total: num(result.total) })}${result.next ? ` ${t("exam.opened", { title: result.next.title })}` : ""}`;
  return `${ended}${t("exam.need", { percent: percent(result.passPercent) })} ${result.attemptsLeft ? t("exam.left", { count: result.attemptsLeft === 1 ? t("count.1") : num(result.attemptsLeft) }) : t("exam.none_left")}`;
});
// The arch fills up to the score.
const shown = ref(0);
watch(data, (value) => value?.result && setTimeout(() => (shown.value = value.result!.score / 100), 60), {
  immediate: true,
});
</script>

<template>
  <div class="wrap flex flex-1 items-center justify-center py-4 md:pt-[70px]">
    <UiLoadError v-if="error && !data" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading || !data" class="h-[538px] w-full max-w-[760px] !rounded-[20px]" />
    <UiCard v-else class="flex w-full max-w-[760px] flex-col items-center text-center md:!p-[60px]">
      <UiArchBadge v-if="!data.result" icon="clock" />
      <UiArch
        v-else
        :width="170"
        :height="215"
        :value="shown"
        :color="data.result.passed ? 'var(--pri)' : 'var(--fail)'"
        class="w-[130px] md:w-[170px]"
      >
        <b class="mt-8 text-[46px] font-semibold" :class="data.result.score >= 40 ? 'text-white' : 'text-ink'">
          {{ percent(data.result.score) }}
        </b>
      </UiArch>
      <h1 class="mt-5 text-h1 font-bold">
        {{ $t(!data.result ? "exam.waiting_title" : data.result.passed ? "exam.passed_title" : "exam.failed_title") }}
      </h1>
      <p class="mt-1 text-lead text-mut">{{ text }}</p>
      <div class="mt-5 flex flex-wrap justify-center gap-3">
        <UiButton
          v-if="data.result?.next"
          :to="
            data.result.next.lessonId
              ? `${base}/items/${data.result.next.itemId}/lessons/${data.result.next.lessonId}`
              : back
          "
        >
          {{ data.result.next.title }}
        </UiButton>
        <UiButton v-else :to="back">
          {{ $t(data.result && !data.result.passed ? "exam.back_lessons" : "exam.back_subject") }}
        </UiButton>
        <UiButton
          v-if="data.result?.canRetry && !data.result.passed"
          variant="plain"
          :to="`${base}/exams/${data.exam.id}`"
        >
          {{ $t("common.retry") }}
        </UiButton>
        <UiButton v-if="data.result?.review" variant="plain" :to="`/attempts/${id}/review`">
          {{ $t("exam.review_answers") }}
        </UiButton>
      </div>
    </UiCard>
  </div>
</template>
