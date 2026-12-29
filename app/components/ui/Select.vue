<!-- <UiSelect v-model="field" label="بوار" :options="[{ value: 'fiqh', label: 'الفقه' }]" /> → list to choose from -->
<script setup lang="ts" generic="T extends string | null">
defineProps<{
  label?: string;
  help?: string;
  error?: string | null;
  options: Array<{ value: T; label: string }>;
  placeholder?: string;
  small?: boolean;
  disabled?: boolean;
  icon?: string;
  ariaLabel?: string;
}>();
const model = defineModel<T>();
const id = useId();
</script>

<template>
  <UiField :label="label" :help="help" :error="error" :for="id" :small="small">
    <div class="relative">
      <Icon
        v-if="icon"
        :name="`lucide:${icon}`"
        class="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[20px]"
        :class="model ? 'text-ink' : 'text-mut'"
      />
      <select
        :id="id"
        :aria-label="ariaLabel"
        :aria-invalid="!!error"
        v-model="model"
        :disabled="disabled"
        class="w-full appearance-none truncate border bg-card pe-11 text-ink outline-none focus:border-acc focus:ring-1 focus:ring-acc disabled:opacity-60"
        :class="[
          small ? 'h-[45px] rounded-[10px] text-[15px]' : 'h-[54px] rounded-xl text-body',
          icon ? 'ps-11' : small ? 'ps-3.5' : 'ps-4',
          error ? 'border-2 border-clay' : 'border-field',
        ]"
      >
        <option v-if="placeholder" :value="undefined" disabled>{{ placeholder }}</option>
        <option v-for="option in options" :key="String(option.value)" :value="option.value">{{ option.label }}</option>
      </select>
      <Icon
        name="lucide:chevron-down"
        class="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-[18px] text-mut"
      />
    </div>
  </UiField>
</template>
