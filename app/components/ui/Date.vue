<!-- <UiDate v-model="form.day" label="ڕۆژ" /> → shows ١٢ / ٤ / ٢٠٠٢, picks with the date picker of the browser; `time` picks an hour, `moment` a day with its hour -->
<script setup lang="ts">
const {
  time = false,
  long = false,
  moment = false,
  icon,
} = defineProps<{
  label?: string;
  help?: string;
  error?: string | null;
  placeholder?: string;
  small?: boolean;
  time?: boolean;
  long?: boolean;
  moment?: boolean;
  icon?: string;
  min?: string;
  max?: string;
}>();
const model = defineModel<string | null>();
const id = useId();
const text = computed(() =>
  !model.value
    ? ""
    : time
      ? clockLong(model.value)
      : moment
        ? `${monthDate(toMoment(model.value.slice(0, 10), model.value.slice(11, 16)))}، ${clock(toMoment(model.value.slice(0, 10), model.value.slice(11, 16)))}`
        : long
          ? longDate(model.value)
          : fullDate(model.value),
);

// Open the picker from anywhere in the box.
function open(event: MouseEvent) {
  try {
    (event.target as HTMLInputElement).showPicker();
  } catch {
    // The browser opens it by itself.
  }
}
</script>

<template>
  <UiField :label="label" :help="help" :error="error" :for="id" :small="small">
    <div
      class="relative flex items-center border bg-card focus-within:border-acc focus-within:ring-1 focus-within:ring-acc"
      :class="[
        small ? 'h-[45px] gap-2.5 rounded-[10px] px-3.5 text-[15px]' : 'h-[54px] gap-3 rounded-xl px-4 text-body',
        error ? 'border-2 border-clay' : 'border-field',
      ]"
    >
      <Icon
        :name="`lucide:${icon ?? (time ? 'clock' : 'calendar')}`"
        :class="small ? (model ? 'text-[20px] text-ink' : 'text-[20px] text-mut') : 'text-[20px] text-mut'"
      />
      <span :class="text ? 'text-ink' : 'text-mut'">
        {{ text || placeholder || $t(time ? "common.time_placeholder" : "common.date_placeholder") }}
      </span>
      <input
        :id="id"
        v-model="model"
        :type="time ? 'time' : moment ? 'datetime-local' : 'date'"
        :min="min"
        :max="max"
        class="absolute inset-0 size-full cursor-pointer opacity-0"
        @click="open"
      />
    </div>
  </UiField>
</template>
