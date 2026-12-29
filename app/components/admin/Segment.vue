<!-- <AdminSegment v-model="status" :options="[{ value: 'open', label: 'کراوە' }]" /> → switch with two or three choices; `wide` fills the line -->
<script setup lang="ts" generic="T extends string">
defineProps<{
  options: Array<{ value: T; label: string; disabled?: boolean }>;
  wide?: boolean;
  disabled?: boolean;
  label?: string;
}>();
const model = defineModel<T>();
const bar = ref<HTMLElement | null>(null);
const { place, markerClass } = useTabMarker(bar, () => model.value);
</script>

<template>
  <div
    ref="bar"
    class="relative inline-flex h-[38px] rounded-[10px] bg-sand p-[3px]"
    :class="wide && 'w-full'"
    role="group"
    :aria-label="label"
  >
    <span
      v-if="place"
      aria-hidden="true"
      class="absolute inset-y-[3px] rounded-lg bg-pri"
      :class="markerClass"
      :style="place"
    />
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="relative rounded-lg px-3.5 transition-colors duration-300 text-[13.5px] font-semibold leading-8 disabled:cursor-not-allowed"
      :class="[model === option.value ? 'text-white' : 'text-mut hover:text-ink', wide && 'flex-1']"
      :aria-pressed="model === option.value"
      :disabled="disabled || option.disabled"
      @click="model = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>
