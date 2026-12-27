<!-- <AdminTabs v-model="tab" :tabs="[{ value: 'all', label: 'هەموو', count: 64 }]" /> → row of tabs with numbers -->
<script setup lang="ts" generic="T extends string">
defineProps<{ tabs: Array<{ value: T; label: string; count?: number }>; inside?: boolean }>();
const model = defineModel<T>();
</script>

<template>
  <div
    class="flex overflow-x-auto border-b border-line [scrollbar-width:none]"
    :class="!inside && 'mb-6'"
    role="tablist"
  >
    <button
      v-for="tab in tabs"
      :key="tab.value"
      type="button"
      role="tab"
      :aria-selected="model === tab.value"
      class="shrink-0 border-b-[3px] px-2 pb-[13px] pt-1 text-[14px] font-semibold leading-6 md:px-3.5 md:text-[15px]"
      :class="model === tab.value ? 'border-acc text-acc' : 'border-transparent text-mut hover:text-acc'"
      @click="model = tab.value"
    >
      {{ tab.label }}
      <template v-if="tab.count !== undefined">({{ num(tab.count) }})</template>
    </button>
  </div>
</template>
