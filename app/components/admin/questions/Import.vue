<!-- <AdminQuestionsImport v-model="open" :bank="bank" :place="path" @done="refresh()" /> → adds many questions from Excel or from text -->
<script setup lang="ts">
import type { NewQuestion } from "~~/shared/types/admin";
import type { SheetResult } from "~/utils/question-sheet";

const { bank, place } = defineProps<{ bank: string; place: string }>();
const emit = defineEmits<{ done: [] }>();
const open = defineModel<boolean>({ required: true });
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const way = ref<"excel" | "text">("excel");
const lines = ref("");
const fileName = ref("");
const problem = ref("");
const sheet = ref<SheetResult | null>(null);

const dialog = useGuardedDialog(open, () => !!lines.value.trim() || !!sheet.value?.questions.length, busy);
watch(open, clear);
function clear() {
  lines.value = fileName.value = problem.value = "";
  sheet.value = null;
}

async function pick(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  clear();
  fileName.value = file.name;
  const words = {
    title: t("admin.questions.question"),
    levels: {
      [t("admin.level.easy")]: "easy" as const,
      [t("admin.level.medium")]: "medium" as const,
      [t("admin.level.hard")]: "hard" as const,
    },
    trueFalse: [t("admin.questions.true"), t("admin.questions.false")],
  };
  const read = await readQuestionSheet(file, words).catch(() => null);
  if (!read) problem.value = t("admin.questions.sheet_wrong");
  else if (read.questions.length + read.errors.length === 0) problem.value = t("admin.questions.sheet_empty");
  else if (read.questions.length > SHEET_LIMIT)
    problem.value = t("admin.questions.sheet_many", { count: num(SHEET_LIMIT) });
  else sheet.value = read;
}

// Each question is a line, its answers are the next lines; the right one starts with *.
const typed = computed<NewQuestion[]>(() =>
  lines.value
    .trim()
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    )
    .filter((block) => block.length)
    .map(([prompt = "", ...answers]) => ({
      prompt,
      kind: "single_choice",
      difficulty: "easy",
      explanation: null,
      options: answers.map((answer) => ({ label: answer.replace(/^\*\s*/, ""), isCorrect: answer.startsWith("*") })),
    })),
);
const bad = computed(() =>
  typed.value.findIndex(
    (row) => row.options.length < 2 || row.options.filter((option) => option.isCorrect).length !== 1,
  ),
);
const questions = computed(() => (way.value === "text" ? typed.value : (sheet.value?.questions ?? [])));
const wrong = computed(() => (way.value === "text" ? bad.value >= 0 : !!sheet.value?.errors.length));

async function send() {
  const [key = "", id] = bank.split(":");
  const count = questions.value.length;
  const sent = await run(
    () => api.post("/admin/questions/import", { [key]: id, questions: questions.value }),
    t("admin.questions.imported", { count: num(count) }),
  );
  if (!sent) return;
  open.value = false;
  emit("done");
}
</script>

<template>
  <UiDialog v-model="dialog" :title="$t('admin.questions.import')" :text="$t('admin.questions.goes_to', { place })">
    <form class="space-y-4" @submit.prevent="send">
      <AdminSegment
        v-model="way"
        wide
        :disabled="busy"
        :options="[
          { value: 'excel', label: $t('admin.questions.by_excel') },
          { value: 'text', label: $t('admin.questions.by_text') },
        ]"
      />
      <template v-if="way === 'excel'">
        <div class="rounded-xl bg-wash p-4">
          <b class="block text-[15px] font-semibold">{{ $t("admin.questions.step_template") }}</b>
          <p class="mb-3 text-[14px] leading-6 text-mut">{{ $t("admin.questions.step_template_text") }}</p>
          <a
            href="/question-template.xlsx"
            download
            class="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-card px-4 text-[14.5px] font-semibold text-acc ring-1 ring-field hover:bg-wash"
          >
            <Icon name="lucide:download" class="text-[18px]" />
            {{ $t("admin.questions.template") }}
          </a>
        </div>
        <div class="rounded-xl bg-wash p-4">
          <b class="mb-3 block text-[15px] font-semibold">{{ $t("admin.questions.step_file") }}</b>
          <label
            class="flex min-h-[64px] cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-field bg-card px-4 py-3 text-[14.5px] font-semibold text-acc hover:border-acc has-focus-visible:border-acc"
          >
            <Icon name="lucide:upload" class="shrink-0 text-[22px]" />
            <span class="min-w-0 flex-1 truncate">{{ fileName || $t("admin.questions.choose_file") }}</span>
            <input
              type="file"
              class="sr-only"
              accept=".xlsx"
              :aria-label="$t('admin.questions.choose_file')"
              :disabled="busy"
              @change="pick"
            />
          </label>
        </div>
        <p v-if="problem" role="alert" class="text-[14px] leading-6 text-clay">{{ problem }}</p>
        <div v-if="sheet?.errors.length" role="alert" class="text-[14px] leading-7 text-clay">
          <b class="block">{{ $t("admin.questions.sheet_fix") }}</b>
          <ul class="max-h-[180px] overflow-y-auto">
            <li v-for="row in sheet.errors" :key="row.row">
              {{ $t(`admin.questions.sheet_error.${row.error}`, { row: num(row.row) }) }}
            </li>
          </ul>
        </div>
      </template>
      <template v-else>
        <p class="text-[14px] leading-6 text-mut">{{ $t("admin.questions.import_text") }}</p>
        <UiInput
          v-model="lines"
          small
          :rows="9"
          :label="$t('admin.menu.questions')"
          :placeholder="$t('admin.questions.import_hint')"
        />
        <p v-if="bad >= 0" class="text-[14px] text-clay">
          {{ $t("admin.questions.import_bad", { number: num(bad + 1) }) }}
        </p>
      </template>
      <div class="grid grid-cols-2 gap-2">
        <UiButton type="submit" size="form" icon="plus" :disabled="!questions.length || wrong" :loading="busy">
          {{
            questions.length && !wrong
              ? $t("admin.questions.add_count", { count: num(questions.length) })
              : $t("admin.questions.add")
          }}
        </UiButton>
        <UiButton size="form" variant="plain" @click="dialog = false">{{ $t("admin.cancel") }}</UiButton>
      </div>
    </form>
  </UiDialog>
</template>
