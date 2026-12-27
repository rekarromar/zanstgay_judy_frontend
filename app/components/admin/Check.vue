<!-- <AdminCheck v-model="on" label="ئاکۆ" /> → small check box -->
<script setup lang="ts">
defineProps<{ label: string; disabled?: boolean }>();
const model = defineModel<boolean>();
</script>

<template>
  <label
    class="grid size-[19px] shrink-0 cursor-pointer place-items-center rounded-md border has-disabled:cursor-not-allowed has-disabled:opacity-50 has-focus-visible:outline-2 has-focus-visible:outline-acc"
    :class="model ? 'border-pri bg-pri text-white' : 'border-field bg-card'"
    @click.stop
  >
    <input v-model="model" type="checkbox" class="sr-only" :aria-label="label" :disabled="disabled" />
    <Icon v-if="model" name="lucide:check" class="text-[13px]" />
  </label>
</template>
