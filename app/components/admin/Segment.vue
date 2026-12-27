<!-- <AdminSegment v-model="status" :options="[{ value: 'open', label: 'کراوە' }]" /> → switch with two or three choices; `wide` fills the line -->
<script setup lang="ts" generic="T extends string">
defineProps<{
  options: Array<{ value: T; label: string; disabled?: boolean }>;
  wide?: boolean;
  disabled?: boolean;
  label?: string;
}>();
const model = defineModel<T>();
</script>

<template>
  <div
    class="inline-flex h-[38px] rounded-[10px] bg-sand p-[3px]"
    :class="wide && 'w-full'"
    role="group"
    :aria-label="label"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="rounded-lg px-3.5 text-[13.5px] font-semibold leading-8 disabled:cursor-not-allowed"
      :class="[model === option.value ? 'bg-pri text-white' : 'text-mut hover:text-ink', wide && 'flex-1']"
      :aria-pressed="model === option.value"
      :disabled="disabled || option.disabled"
      @click="model = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>
