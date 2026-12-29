<!-- <AdminQuestionForm :question="row" @done="refresh()" /> → prompt, answers and level of a question; without `question` it adds one to `owner` -->
<script setup lang="ts">
import type { Question } from "~~/shared/types/admin";

const { question, owner } = defineProps<{ question?: Question | null; owner?: Record<string, string> }>();
const emit = defineEmits<{
  done: [removed?: boolean];
  created: [row: { id: string; prompt: string; difficulty: string }];
  dirty: [value: boolean];
}>();
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const removing = ref(false);
const form = reactive({
  prompt: "",
  kind: "single_choice" as Question["kind"],
  difficulty: "easy" as Question["difficulty"],
  explanation: "",
  right: 0,
  options: ["", ""] as string[],
});

const initial = ref("");
const changed = computed(() => !!initial.value && JSON.stringify(form) !== initial.value);
useUnsaved(changed);
watch(changed, (value) => emit("dirty", value), { flush: "sync" });
watch(
  () => question,
  (row) => {
    if (changed.value) return;
    Object.assign(form, {
      prompt: row?.prompt ?? "",
      kind: row?.kind ?? "single_choice",
      difficulty: row?.difficulty ?? "easy",
      explanation: row?.explanation ?? "",
      right: Math.max(0, row?.options.findIndex((option) => option.isCorrect) ?? 0),
      options: row?.options.map((option) => option.label) ?? ["", "", "", ""],
    });
    initial.value = JSON.stringify(form);
  },
  { immediate: true },
);

function setKind(kind?: Question["kind"]) {
  if (!kind || kind === form.kind) return;
  Object.assign(form, {
    kind,
    right: 0,
    options: kind === "true_false" ? [t("admin.questions.true"), t("admin.questions.false")] : ["", "", "", ""],
  });
}

function removeOption(index: number) {
  form.options.splice(index, 1);
  if (form.right === index) form.right = 0;
  else if (form.right > index) form.right--;
}

async function save() {
  const options = form.options
    .map((label, index) => ({ label: label.trim(), isCorrect: index === form.right }))
    .filter((option) => option.label);
  const body = {
    prompt: form.prompt.trim(),
    kind: form.kind,
    difficulty: form.difficulty,
    explanation: form.explanation.trim() || null,
    options,
  };
  const result = await run(
    () =>
      question
        ? api.patch<{ id: string }>(`/admin/questions/${question.id}`, body)
        : api.post<{ id: string }>("/admin/questions", { ...owner, ...body }),
    t("common.saved"),
  );
  if (!result) return;
  if (!question) {
    emit("created", { id: result.id, prompt: body.prompt, difficulty: body.difficulty });
    Object.assign(form, {
      prompt: "",
      explanation: "",
      right: 0,
      options: form.kind === "true_false" ? form.options : ["", "", "", ""],
    });
  }
  initial.value = JSON.stringify(form);
  emit("done");
}

async function remove() {
  if (!(await run(() => api.delete(`/admin/questions/${question!.id}`), t("admin.deleted")))) return;
  removing.value = false;
  initial.value = "";
  emit("done", true);
}
</script>

<template>
  <form @submit.prevent="save">
    <p v-if="question?.exams" class="mb-3 rounded-xl bg-goldbg p-3 text-[14px] text-gold">
      {{ t("manage.sharedQuestion", { count: num(question.exams) }) }}
    </p>
    <UiInput
      v-model="form.prompt"
      small
      required
      icon="file-text"
      :maxlength="1000"
      :label="$t('admin.questions.question')"
    />
    <AdminSegment
      v-if="!question"
      class="mt-3"
      wide
      :model-value="form.kind"
      :options="[
        { value: 'single_choice', label: $t('admin.questions.kind.single_choice') },
        { value: 'true_false', label: $t('admin.questions.kind.true_false') },
      ]"
      @update:model-value="setKind"
    />
    <fieldset class="mt-3.5 min-w-0">
      <legend class="mb-2 text-[14px] font-semibold leading-6">{{ $t("admin.questions.answers") }}</legend>
      <div class="space-y-3">
        <div
          v-for="(_, i) in form.options"
          :key="i"
          class="flex h-[45px] items-center gap-2.5 rounded-[10px] px-3"
          :class="form.right === i ? 'bg-wash ring-2 ring-pri' : 'bg-card ring-1 ring-field'"
        >
          <label
            class="grid size-6 shrink-0 cursor-pointer place-items-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-acc"
            :class="form.right === i ? 'bg-pri text-white' : 'border border-field'"
          >
            <input
              v-model="form.right"
              type="radio"
              name="right"
              class="sr-only"
              :value="i"
              :aria-label="$t('admin.questions.right', { number: num(i + 1) })"
            />
            <Icon v-if="form.right === i" name="lucide:check" class="text-[14px]" />
          </label>
          <input
            v-model="form.options[i]"
            class="min-w-0 flex-1 bg-transparent text-[15px] font-semibold outline-none"
            :maxlength="500"
            :readonly="form.kind === 'true_false'"
            :required="form.right === i || i < 2"
            :aria-label="$t('admin.questions.answer', { number: num(i + 1) })"
          />
          <button
            v-if="form.kind === 'single_choice' && form.options.length > 2"
            type="button"
            class="shrink-0 text-mut hover:text-clay"
            :aria-label="$t('admin.delete')"
            @click="removeOption(i)"
          >
            <Icon name="lucide:x" class="!block text-[17px]" />
          </button>
        </div>
      </div>
      <button
        v-if="form.kind === 'single_choice' && form.options.length < 8"
        type="button"
        class="mt-3 text-[14px] font-semibold leading-6 text-acc hover:underline"
        @click="form.options.push('')"
      >
        {{ $t("admin.questions.add_answer") }}
      </button>
    </fieldset>
    <p class="mb-2 mt-2.5 text-[14px] font-semibold leading-6">{{ $t("admin.questions.level") }}</p>
    <AdminSegment
      v-model="form.difficulty"
      wide
      :options="[
        { value: 'easy', label: $t('admin.level.easy') },
        { value: 'medium', label: $t('admin.level.medium') },
        { value: 'hard', label: $t('admin.level.hard') },
      ]"
    />
    <UiInput
      v-model="form.explanation"
      small
      icon="pencil"
      class="mt-3"
      :maxlength="2000"
      :label="$t('admin.questions.explanation')"
    />
    <UiButton
      type="submit"
      size="form"
      block
      class="mt-3"
      :disabled="
        (!owner && !question) ||
        !form.prompt.trim() ||
        !form.options[form.right]?.trim() ||
        form.options.filter((row) => row.trim()).length < 2
      "
      :loading="busy"
    >
      {{ $t("common.save") }}
    </UiButton>
    <button
      v-if="question"
      type="button"
      class="mt-3 w-full text-center text-[14px] font-semibold text-clay hover:underline"
      @click="removing = true"
    >
      {{ $t("admin.questions.remove") }}
    </button>
    <AdminConfirm
      v-model="removing"
      :title="$t('admin.questions.remove')"
      :text="$t('admin.questions.remove_text')"
      :action="$t('admin.delete')"
      :busy="busy"
      @confirm="remove"
    />
  </form>
</template>
