<!-- <UiBirthDate v-model="form.birthDate" label="ڕێکەوتی لەدایکبوون" /> → day, month and year in one box; gives 2002-04-12, or "" until the date is right -->
<script setup lang="ts">
const { label, help, error } = defineProps<{ label?: string; help?: string; error?: string | null }>();
const model = defineModel<string>({ required: true });
const { t } = useI18n();
const id = useId();
const PARTS = [
  { key: "day", size: 2, max: 31 },
  { key: "month", size: 2, max: 12 },
  { key: "year", size: 4, max: 9999 },
] as const;
const typed = ref(["", "", ""]);
const boxes = ref<HTMLInputElement[]>([]);

// The typed parts as 2002-04-12, or "" when there is no such day.
const date = computed(() => {
  const [day, month, year] = typed.value as [string, string, string];
  if (!day || !month || year.length < 4) return "";
  const text = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  const real = new Date(`${text}T00:00:00Z`);
  const exists = !Number.isNaN(real.getTime()) && real.toISOString().startsWith(text);
  return exists && text > "1900-01-01" && text < localDay() ? text : "";
});
const complete = computed(() => typed.value[0] && typed.value[1] && typed.value[2]!.length === 4);
const problem = computed(() => (complete.value && !date.value ? t("auth.birth_wrong") : error));

// A date from outside fills the parts.
watch(
  model,
  (value) => {
    if (!value || value === date.value) return;
    const [year, month, day] = value.split("-") as [string, string, string];
    typed.value = [String(+day), String(+month), year];
  },
  { immediate: true },
);

// A half written date stops the form.
watch([date, typed], () => {
  model.value = date.value;
  const started = typed.value.some(Boolean);
  boxes.value[2]?.setCustomValidity(started && !date.value ? t("auth.birth_wrong") : "");
});

// Any kind of digit can be typed; a full part moves on to the next one.
function write(index: number, event: Event) {
  const input = event.target as HTMLInputElement;
  const { size, max } = PARTS[index]!;
  const digits = input.value
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replace(/\D/g, "")
    .slice(0, size);
  input.value = num(digits);
  typed.value = typed.value.map((part, i) => (i === index ? digits : part));
  const full = digits.length === size || +digits * 10 > max;
  if (full && (event as InputEvent).inputType !== "deleteContentBackward") boxes.value[index + 1]?.focus();
}

// Backspace in an empty part goes back.
function back(index: number, event: KeyboardEvent) {
  if (typed.value[index] || !index) return;
  event.preventDefault();
  boxes.value[index - 1]?.focus();
}
</script>

<template>
  <UiField :label="label" :help="date ? longDate(date) : help" :error="problem" :for="`${id}-0`">
    <div
      class="flex h-[54px] items-center overflow-hidden rounded-xl border bg-card ps-4 text-body focus-within:border-acc focus-within:ring-1 focus-within:ring-acc"
      :class="problem ? 'border-2 border-clay' : 'border-field'"
      role="group"
      :aria-label="label"
    >
      <Icon name="lucide:calendar" class="shrink-0 text-[20px] text-mut" />
      <template v-for="(part, i) in PARTS" :key="part.key">
        <span v-if="i" class="text-mut/60" aria-hidden="true">/</span>
        <input
          :id="`${id}-${i}`"
          ref="boxes"
          :value="num(typed[i])"
          type="text"
          inputmode="numeric"
          :autocomplete="`bday-${part.key}`"
          :placeholder="$t(`auth.${part.key}`)"
          :aria-label="$t(`auth.${part.key}`)"
          class="h-full w-0 min-w-0 bg-transparent text-center text-ink outline-none placeholder:text-mut"
          :class="part.key === 'year' ? 'flex-[1.4]' : 'flex-1'"
          @input="write(i, $event)"
          @focus="($event.target as HTMLInputElement).select()"
          @click="($event.target as HTMLInputElement).select()"
          @keydown.backspace="back(i, $event)"
        />
      </template>
    </div>
  </UiField>
</template>
