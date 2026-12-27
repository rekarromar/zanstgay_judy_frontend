<!-- <HomeLessons /> → the six lessons of a day; the lessons up to the mouse light up, a press keeps them -->
<script setup lang="ts">
const text = useHomeText();
const hover = ref(0);
const kept = ref(0);
const lit = computed(() => hover.value || kept.value);
</script>

<template>
  <ol class="grid grid-cols-6 gap-[5px] md:gap-2.5" @pointerleave="hover = 0">
    <li
      v-for="i in 6"
      :key="i"
      class="flex h-[53px] cursor-pointer flex-col items-center justify-center rounded-xl bg-pri text-white transition duration-300 select-none md:h-[109px]"
      :class="[
        lit && i > lit && 'opacity-45',
        lit && i <= lit && 'shadow-[0_10px_24px_-6px_rgb(60_101_148/.7)]',
        i === lit && '-translate-y-2 scale-[1.04]',
      ]"
      :style="{ transitionDelay: `${lit && i < lit ? (lit - i) * 30 : 0}ms` }"
      @pointerenter="$event.pointerType === 'mouse' && (hover = i)"
      @click="kept = kept === i ? 0 : i"
    >
      <b class="text-[17px] font-semibold md:text-[21px] md:leading-9">
        <span class="max-md:sr-only">{{ text("lesson") }}</span>
        {{ num(i) }}
      </b>
      <span class="mt-1 text-[15px] leading-6 text-on-deep max-md:hidden">{{ text("hour") }}</span>
    </li>
  </ol>
</template>
