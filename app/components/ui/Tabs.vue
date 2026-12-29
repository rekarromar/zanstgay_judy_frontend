<!-- <UiTabs v-model="view" :tabs="[{ value: 'lessons', icon: 'play', label: 'وانەکان', count: 12 }]" /> → large tabs with an icon -->
<script setup lang="ts" generic="T extends string">
defineProps<{ tabs: Array<{ value: T; icon: string; label: string; count?: number }> }>();
const model = defineModel<T>({ required: true });
const bar = ref<HTMLElement | null>(null);
const { place, markerClass } = useTabMarker(bar, () => model.value);
watch(model, () => fadeBelow(bar.value), { flush: "post" });
</script>

<template>
  <div ref="bar" class="relative flex gap-1 rounded-xl bg-wash p-1.5 md:w-fit" role="tablist">
    <span
      v-if="place"
      aria-hidden="true"
      class="absolute inset-y-1.5 rounded-lg bg-card shadow-sm"
      :class="markerClass"
      :style="place"
    />
    <button
      v-for="tab in tabs"
      :key="tab.value"
      type="button"
      role="tab"
      class="relative flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg px-1.5 text-[15px] font-semibold transition md:whitespace-nowrap md:px-6 md:text-body"
      :class="tab.value === model ? 'text-acc' : 'text-mut hover:text-acc'"
      :aria-selected="tab.value === model"
      @click="model = tab.value"
    >
      <Icon :name="`lucide:${tab.icon}`" class="shrink-0 text-[19px] max-md:!hidden" />
      {{ tab.label }}
      <template v-if="tab.count !== undefined">({{ num(tab.count) }})</template>
    </button>
  </div>
</template>
