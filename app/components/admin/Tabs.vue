<!-- <AdminTabs v-model="tab" :tabs="[{ value: 'all', label: 'هەموو', count: 64 }]" /> → row of tabs with numbers -->
<script setup lang="ts" generic="T extends string">
defineProps<{ tabs: Array<{ value: T; label: string; icon?: string; count?: number }>; inside?: boolean }>();
const model = defineModel<T>();
const bar = ref<HTMLElement | null>(null);
const { place, markerClass } = useTabMarker(bar, () => model.value);
watch(model, () => fadeBelow(bar.value), { flush: "post" });
</script>

<template>
  <div
    ref="bar"
    class="relative flex overflow-x-auto border-b border-line [scrollbar-width:none]"
    :class="!inside && 'mb-6'"
    role="tablist"
  >
    <button
      v-for="tab in tabs"
      :key="tab.value"
      type="button"
      role="tab"
      :aria-selected="model === tab.value"
      class="shrink-0 px-2 pb-4 pt-1 text-[14px] font-semibold leading-6 md:px-3.5 md:text-[15px]"
      :class="model === tab.value ? 'text-acc' : 'text-mut hover:text-acc'"
      @click="model = tab.value"
    >
      <Icon v-if="tab.icon" :name="`lucide:${tab.icon}`" class="me-1 align-[-3px] text-[18px]" />
      {{ tab.label }}
      <template v-if="tab.count !== undefined">({{ num(tab.count) }})</template>
    </button>
    <span
      v-if="place"
      aria-hidden="true"
      class="absolute bottom-0 h-[3px] rounded-full bg-acc"
      :class="markerClass"
      :style="place"
    />
  </div>
</template>
