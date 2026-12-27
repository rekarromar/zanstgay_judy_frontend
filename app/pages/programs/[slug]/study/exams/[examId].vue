<script setup lang="ts">
interface Info {
  id: string;
  kind: string;
  title: string;
  questions: number;
  minutes: number;
  passPercent: number;
  maxAttempts: number;
  opensAt: string | null;
  closesAt: string | null;
  attemptsLeft: number;
  attemptsUsed: number;
  state: string;
  reason?: string;
  attemptId: string | null;
  parent: { itemId: string | null; nodeId: string | null; title: string };
}

definePageMeta({ layout: "app", middleware: "user-auth" });
const route = useRoute();
const slug = String(route.params.slug);
const api = useApi();
const { t } = useI18n();
const { run, busy } = useAction();
const { data: exam, error, loading, refresh } = useLoad<Info>(`/programs/${slug}/exams/${route.params.examId}`);
useHead({ title: () => exam.value?.title });
const back = computed(() =>
  exam.value?.parent.itemId
    ? `/programs/${slug}/study/items/${exam.value.parent.itemId}`
    : `/programs/${slug}/study/plan`,
);
const facts = computed(() =>
  exam.value
    ? [
        ["questions", num(exam.value.questions)],
        ["minutes", num(exam.value.minutes)],
        ["pass", percent(exam.value.passPercent)],
        ["attempts", num(exam.value.state === "open" ? exam.value.attemptsLeft : exam.value.maxAttempts)],
      ]
    : [],
);

// Start a new attempt or go on with the running one.
async function start() {
  if (exam.value?.state === "running") return navigateTo(`/attempts/${exam.value.attemptId}`);
  const attempt = await run(() =>
    api.post<{ attemptId: string; token: string }>(`/programs/${slug}/exams/${route.params.examId}/attempts`),
  );
  if (!attempt) return refresh();
  sessionStorage.setItem(`judi-attempt:${attempt.attemptId}`, attempt.token);
  await navigateTo(`/attempts/${attempt.attemptId}`);
}

// Why the exam cannot start now.
const closed = computed(() => {
  const info = exam.value;
  if (!info || info.state === "open" || info.state === "running") return "";
  if (info.reason === "exam_not_open")
    return t("exam.opens", { date: monthDate(info.opensAt!), time: clock(info.opensAt!) });
  return t(
    `exam.${["passed", "failed", "waiting", "closed", "locked", "not_opened"].includes(info.state) ? info.state : "not_opened"}`,
  );
});
</script>

<template>
  <div class="wrap flex flex-col">
    <UiBack :to="back">{{ exam?.parent.title ?? $t("tabs.plan") }}</UiBack>
    <UiLoadError v-if="error && !exam" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading || !exam" class="mx-auto h-[540px] w-full max-w-[760px] !rounded-[20px]" />
    <UiCard v-else class="mx-auto w-full max-w-[760px] max-md:!px-7 md:!px-12 md:!py-[46px]">
      <h1 class="text-h1 font-bold">{{ exam.title }}</h1>
      <p class="text-lead text-mut">{{ exam.parent.title }}</p>
      <dl class="mt-6 grid grid-cols-2 gap-y-4 border-b border-line pb-6 md:mt-[30px] md:grid-cols-4">
        <div v-for="[key, value] in facts" :key="key" class="flex flex-col-reverse">
          <dt class="text-body text-mut">{{ $t(`exam.${key}`) }}</dt>
          <dd class="text-[40px] font-semibold leading-[1.25] text-acc">{{ value }}</dd>
        </div>
      </dl>
      <ul class="mt-7 space-y-3">
        <li v-for="i in 3" :key="i" class="flex items-start gap-3 text-body">
          <Icon name="lucide:check" class="mt-1 shrink-0 text-[20px] text-acc" />
          {{ $t(`exam.rule${i}`) }}
        </li>
      </ul>
      <p v-if="closed" class="mt-6 flex items-start gap-3 rounded-xl bg-goldbg px-[18px] py-4 text-body">
        <Icon name="lucide:circle-alert" class="mt-1 shrink-0 text-[21px] text-gold" />
        {{ closed }}
      </p>
      <div class="mt-6 flex flex-wrap gap-3 max-md:*:w-full">
        <UiButton v-if="!closed" :loading="busy" @click="start">
          {{
            $t(
              exam.state === "running"
                ? "exam.continue"
                : exam.kind.endsWith("quiz")
                  ? "exam.start_quiz"
                  : "exam.start",
            )
          }}
        </UiButton>
        <UiButton v-else-if="exam.attemptId" :to="`/attempts/${exam.attemptId}/result`">
          {{ $t("exam.see_result") }}
        </UiButton>
        <UiButton v-else variant="plain" :to="back">{{ $t("exam.back") }}</UiButton>
      </div>
    </UiCard>
  </div>
</template>
