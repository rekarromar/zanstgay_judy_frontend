<!-- <UiPageLight /> → the two soft lights and the arch lines behind every page -->
<script setup lang="ts">
// Four arches, one inside the other: width, height and top of each.
const ARCHES = [
  [432, 518.4, 130, 0.3],
  [604.8, 725.76, 65.2, 0.25],
  [792, 950.4, 0.4, 0.2],
  [993.6, 1192.3, -64.4, 0.15],
] as const;
const id = useId();

// The brand arch around x = 0.
function arch(width: number, height: number, top: number) {
  const c = Math.min(width * 0.6, height);
  const x = -width / 2;
  return `M${x} ${top + height}V${top + c}C${x} ${top + c * 0.42} ${x + width * 0.25} ${top + c * 0.1} 0 ${top}C${width * 0.25} ${top + c * 0.1} ${-x} ${top + c * 0.42} ${-x} ${top + c}V${top + height}`;
}
</script>

<template>
  <div class="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-paper page-light" aria-hidden="true">
    <svg
      class="absolute start-auto left-[10%] top-0 h-[1130px] w-px origin-top overflow-visible max-xl:origin-[0_130px] max-xl:scale-[.58] max-md:scale-[.43]"
      fill="none"
      stroke-width="1.3"
    >
      <defs>
        <linearGradient
          v-for="([, height, top, opacity], i) in ARCHES"
          :id="`${id}${i}`"
          :key="i"
          x1="0"
          :y1="top"
          x2="0"
          :y2="top + height * 0.96"
          gradientUnits="userSpaceOnUse"
        >
          <stop stop-color="var(--arch-line)" :stop-opacity="opacity" />
          <stop offset="1" stop-color="var(--arch-line)" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path
        v-for="([width, height, top], i) in ARCHES"
        :key="i"
        :d="arch(width, height, top)"
        :stroke="`url(#${id}${i})`"
      />
    </svg>
  </div>
</template>
