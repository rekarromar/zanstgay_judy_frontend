<!-- <UiSwitch v-model="on" label="وتەی ڕۆژانە" /> → on and off; the knob is on the left when on -->
<script setup lang="ts">
defineProps<{ label: string; disabled?: boolean; small?: boolean }>();
const model = defineModel<boolean>();
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="model"
    :aria-label="label"
    :disabled="disabled"
    class="relative shrink-0 rounded-full transition-colors disabled:opacity-60"
    :class="[model ? 'bg-pri' : 'bg-line', small ? 'h-[27px] w-[46px]' : 'h-[30px] w-[52px]']"
    @click="model = !model"
  >
    <span
      class="absolute top-1 rounded-full bg-white shadow transition-[inset-inline-start]"
      :class="[small ? 'size-[19px]' : 'size-[22px]', model ? (small ? 'start-[23px]' : 'start-[26px]') : 'start-1']"
    />
  </button>
</template>
