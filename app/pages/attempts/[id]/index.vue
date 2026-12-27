<script setup lang="ts">
interface Question {
  id: string;
  prompt: string;
  selected: string | null;
  options: Array<{ id: string; label: string }>;
}
interface Attempt {
  id: string;
  slug: string;
  status: string;
  exam: { id: string; title: string };
  expiresAt: string;
  now: string;
  questions: Question[];
}

definePageMeta({ layout: "exam", middleware: "user-auth" });
const id = String(useRoute().params.id);
const key = `judi-attempt:${id}`;
const { t } = useI18n();
const api = useApi();
const toast = useToast();
const { run, busy } = useAction();
const attempt = ref<Attempt | null>(null);
const failed = ref<unknown>(null);
const step = ref(0);
const token = ref("");
const taken = ref(false);
const left = ref(0);
const saving = ref(0);
const saved = ref(false);
// Clock of the server minus the clock of this device.
let skew = 0;
useHead({ title: () => attempt.value?.exam.title });

const questions = computed(() => attempt.value?.questions ?? []);
const question = computed(() => questions.value[step.value]);
const checking = computed(() => !!questions.value.length && step.value === questions.value.length);
const answered = computed(() => questions.value.filter((row) => row.selected).length);
const lastOpen = computed(() => questions.value.findIndex((row) => !row.selected));
const result = `/attempts/${id}/result`;
const time = computed(() =>
  num(`${String(Math.floor(left.value / 60)).padStart(2, "0")}:${String(left.value % 60).padStart(2, "0")}`),
);

async function load() {
  failed.value = null;
  try {
    const data = await api.get<Attempt>(`/attempts/${id}`);
    if (data.status !== "in_progress") return navigateTo(result, { replace: true });
    skew = Date.parse(data.now) - Date.now();
    attempt.value = data;
    tick();
    token.value = sessionStorage.getItem(key) ?? "";
    if (!token.value) await resume();
  } catch (error) {
    failed.value = error;
  }
}

// Take the exam over in this tab; the other tab can no longer save.
async function resume() {
  const answer = await api.post<{ token: string }>(`/attempts/${id}/resume`);
  token.value = answer.token;
  sessionStorage.setItem(key, answer.token);
  taken.value = false;
}

async function submit() {
  if (busy.value) return;
  if (await run(() => api.post(`/attempts/${id}/submit`))) {
    sessionStorage.removeItem(key);
    await navigateTo(result, { replace: true });
  }
}

// The server ends the exam too; this only shows the result at once.
function tick() {
  if (!attempt.value) return;
  left.value = Math.max(0, Math.round((Date.parse(attempt.value.expiresAt) - Date.now() - skew) / 1000));
  if (!left.value) void submit();
}
useIntervalFn(tick, 1000);

// Save each answer; an answer that was not saved goes back.
async function choose(row: Question, option: string) {
  if (row.selected === option) return;
  const before = row.selected;
  row.selected = option;
  saved.value = false;
  saving.value++;
  try {
    await api.put(`/attempts/${id}/answers/${row.id}`, { optionId: option }, { "X-Attempt-Token": token.value });
    saved.value = true;
  } catch (error) {
    row.selected = before;
    if (apiCode(error) === "session_mismatch") taken.value = true;
    else if (apiCode(error) === "attempt_finished") await navigateTo(result, { replace: true });
    else toast.fail(error);
  } finally {
    saving.value--;
  }
}
watch(step, () => {
  saved.value = false;
  window.scrollTo({ top: 0 });
});

// Tell the server when the learner leaves the page.
useEventListener(import.meta.client ? document : null, "visibilitychange", () => {
  if (document.hidden && attempt.value)
    void api.post(`/attempts/${id}/violations`, { kind: "hidden" }).catch(() => null);
});
onMounted(load);
</script>

<template>
  <div class="px-3 pb-16 pt-2.5 md:px-6 md:pt-3.5 xl:pt-4">
    <header
      v-if="attempt"
      class="sticky top-2.5 z-30 mx-auto flex h-[58px] max-w-[1240px] items-center justify-between rounded-[20px] glass-card px-4 md:h-[68px] md:px-7"
    >
      <div class="leading-[22px]">
        <h2 class="text-body font-semibold leading-6">{{ attempt.exam.title }}</h2>
        <p class="text-[15px] text-mut">
          {{
            $t("exam.question_of", { number: num(Math.min(step + 1, questions.length)), total: num(questions.length) })
          }}
        </p>
      </div>
      <p
        class="flex items-center gap-2 text-[21px] font-semibold"
        :class="left < 60 ? 'text-clay' : 'text-acc'"
        role="timer"
      >
        <Icon name="lucide:clock" class="text-[22px]" />
        {{ time }}
      </p>
    </header>
    <UiLoadError v-if="failed" :error="failed" @retry="load" />
    <UiSkeleton v-else-if="!attempt" class="mx-auto mt-32 h-96 max-w-[760px] !rounded-[20px]" />

    <main v-else-if="checking" class="mx-auto mt-6 w-full max-w-[760px] md:mt-9">
      <UiCard class="md:!px-11 md:!py-10">
        <h1 class="text-h1 font-bold">{{ $t("exam.check") }}</h1>
        <p class="text-lead text-mut">
          {{ $t("exam.answered", { count: num(answered), total: num(questions.length) }) }}
        </p>
        <ol class="mt-7">
          <li v-for="(row, i) in questions" :key="row.id" class="border-b border-line last:border-0">
            <button type="button" class="flex w-full items-center py-[15.5px] text-start" @click="step = i">
              <b class="w-10 shrink-0 text-body font-semibold text-mut">{{ num(i + 1) }}</b>
              <span class="flex-1 text-body font-semibold hover:underline">{{ row.prompt }}</span>
              <Icon v-if="row.selected" name="lucide:check" class="ms-3 text-[21px] text-green" />
              <UiChip v-else tone="gold" class="ms-3">{{ $t("exam.not_answered") }}</UiChip>
            </button>
          </li>
        </ol>
        <p class="mt-6 flex items-start gap-3 rounded-xl bg-goldbg px-[18px] py-4 text-body">
          <Icon name="lucide:circle-alert" class="mt-1 shrink-0 text-[21px] text-gold" />
          {{ $t("exam.last_warning") }}
        </p>
        <div class="mt-6 flex flex-col gap-3 md:flex-row">
          <UiButton icon="check" :loading="busy" :disabled="saving > 0" @click="submit">
            {{ $t("exam.submit") }}
          </UiButton>
          <UiButton variant="plain" @click="step = lastOpen < 0 ? questions.length - 1 : lastOpen">
            {{ $t("exam.back_to", { number: num((lastOpen < 0 ? questions.length - 1 : lastOpen) + 1) }) }}
          </UiButton>
        </div>
      </UiCard>
    </main>

    <main v-else-if="question" class="mx-auto mt-6 w-full max-w-[760px] px-2 md:mt-9 md:px-0">
      <nav class="flex flex-wrap justify-center gap-2" :aria-label="$t('exam.questions')">
        <button
          v-for="(row, i) in questions"
          :key="row.id"
          type="button"
          class="grid size-11 place-items-center rounded-xl text-[17px] font-semibold"
          :class="[
            i === step ? 'border-[3px] border-star' : row.selected ? '' : 'border border-field',
            row.selected || i === step ? 'bg-pri text-white' : 'bg-card text-mut',
          ]"
          :aria-current="i === step || undefined"
          @click="step = i"
        >
          {{ num(i + 1) }}
        </button>
      </nav>
      <h1 id="question" class="mt-6 text-h1 font-bold md:mt-[66px]">{{ question.prompt }}</h1>
      <div class="mt-6 space-y-6 md:mt-[27px]" role="radiogroup" aria-labelledby="question">
        <label
          v-for="option in question.options"
          :key="option.id"
          class="flex min-h-[68px] cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-[19px] font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-acc"
          :class="question.selected === option.id ? 'bg-wash ring-2 ring-pri' : 'bg-card ring-1 ring-field'"
        >
          <input
            type="radio"
            class="sr-only"
            :name="question.id"
            :checked="question.selected === option.id"
            @change="choose(question, option.id)"
          />
          <span
            class="grid size-6 shrink-0 place-items-center rounded-full"
            :class="question.selected === option.id ? 'bg-pri text-white' : 'border border-field'"
          >
            <Icon v-if="question.selected === option.id" name="lucide:check" class="text-[14px]" />
          </span>
          {{ option.label }}
        </label>
      </div>
      <div class="mt-9 flex justify-between">
        <UiButton variant="plain" :disabled="!step" @click="step--">{{ $t("exam.previous") }}</UiButton>
        <UiButton @click="step++">{{ $t("exam.next") }}</UiButton>
      </div>
      <p class="mt-6 flex h-7 items-center justify-center gap-2 text-[15px] text-mut" aria-live="polite">
        <template v-if="saving">{{ $t("study.note_saving") }}</template>
        <template v-else-if="saved">
          <Icon name="lucide:check" class="text-[17px]" />
          {{ $t("exam.saved") }}
        </template>
      </p>
    </main>
    <UiDialog v-model="taken" :title="$t('exam.other_tab')" :text="$t('exam.other_tab_text')">
      <UiButton block @click="run(resume)">{{ $t("exam.continue_here") }}</UiButton>
    </UiDialog>
  </div>
</template>
