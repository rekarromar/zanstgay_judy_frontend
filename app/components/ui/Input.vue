<!-- <UiInput v-model="email" label="ئیمەیڵ" icon="mail" type="email" /> → labelled box with an icon; `rows` makes it a text area -->
<script setup lang="ts">
const {
  type = "text",
  icon,
  rows,
  max,
  percent: asPercent,
} = defineProps<{
  label?: string;
  ariaLabel?: string;
  type?: string;
  icon?: string;
  placeholder?: string;
  help?: string;
  error?: string | null;
  small?: boolean;
  percent?: boolean;
  rows?: number;
  autocomplete?: string;
  ltr?: boolean;
  quran?: boolean;
  required?: boolean;
  disabled?: boolean;
  max?: number;
  maxlength?: number;
}>();
const model = defineModel<string | number | null>();
const id = useId();
const shown = ref(false);
const typing = ref(false);
const box =
  "w-full border bg-card text-ink outline-none transition placeholder:text-mut focus:border-acc focus:ring-1 focus:ring-acc disabled:opacity-60";
const inputType = computed(() => (type === "number" || (type === "password" && shown.value) ? "text" : type));

// Numbers are shown with the digits of the page; any kind of digit can be typed.
const text = computed({
  get: () =>
    type === "number" && model.value !== null && model.value !== undefined
      ? `${num(model.value)}${asPercent && !typing.value ? "٪" : ""}`
      : model.value,
  set: (value) => {
    if (type !== "number") return void (model.value = value);
    const digits = String(value ?? "")
      .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15))
      .replace(/\D/g, "");
    model.value = digits ? Math.min(max ?? Infinity, Number(digits)) : null;
  },
});
</script>

<template>
  <UiField :label="label" :help="help" :error="error" :for="id" :small="small">
    <div class="relative">
      <Icon
        v-if="icon"
        :name="`lucide:${icon}`"
        class="pointer-events-none absolute"
        :class="[
          small ? 'start-3.5 text-[20px]' : 'start-4 text-[20px]',
          small && model ? 'text-ink' : 'text-mut',
          rows ? 'top-3' : 'top-1/2 -translate-y-1/2',
        ]"
      />
      <textarea
        v-if="rows"
        :id="id"
        v-model="model"
        :aria-label="ariaLabel ?? (!label ? placeholder : undefined)"
        :required="required"
        :rows="rows"
        :placeholder="placeholder"
        :maxlength="maxlength"
        :disabled="disabled"
        :aria-invalid="!!error"
        :class="[
          box,
          small ? 'rounded-[10px] px-3.5 py-2.5 text-[15px]' : 'rounded-xl px-4 py-3.5 text-body',
          icon && 'ps-12',
          quran && 'font-quran text-[21px] leading-[1.9]',
          error ? 'border-2 border-clay' : 'border-field',
        ]"
      />
      <input
        v-else
        :id="id"
        v-model="text"
        :aria-label="ariaLabel ?? (!label ? placeholder : undefined)"
        @focus="typing = true"
        @blur="typing = false"
        :type="inputType"
        :inputmode="type === 'number' ? 'numeric' : undefined"
        :placeholder="placeholder"
        :autocomplete="autocomplete"
        :required="required"
        :disabled="disabled"
        :maxlength="maxlength"
        :aria-invalid="!!error"
        :dir="ltr && model ? 'ltr' : undefined"
        :class="[
          box,
          small ? 'h-[45px] rounded-[10px] px-3.5 text-[15px]' : 'h-[54px] rounded-xl px-4 text-body',
          icon && (small ? 'ps-11' : 'ps-12'),
          ltr && model && 'text-right',
          ltr && model && icon && (small ? 'pl-3.5 pr-11' : 'pl-4 pr-12'),
          type === 'password' && 'pe-12',
          error ? 'border-2 border-clay' : 'border-field',
        ]"
      />
      <button
        v-if="type === 'password'"
        type="button"
        class="absolute end-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-mut hover:text-ink"
        :aria-label="$t(shown ? 'common.hide_password' : 'common.show_password')"
        @click="shown = !shown"
      >
        <Icon :name="shown ? 'lucide:eye-off' : 'lucide:eye'" class="text-[20px]" />
      </button>
    </div>
  </UiField>
</template>
