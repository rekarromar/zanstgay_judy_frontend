<!-- <UiScene /> → night sky with a few stars, soft arches and mountains; fills its parent -->
<script setup lang="ts">
const { tone = "card" } = defineProps<{
  tone?: "card" | "menu" | "video" | "violet" | "green" | "gold" | "clay" | "short" | "deep";
}>();

const TONES = {
  card: ["var(--scene-a)", "var(--scene-b)"],
  menu: ["var(--menu-a)", "var(--menu-b)"],
  video: ["#263A52", "#8FA5BC"],
  violet: ["#4B4770", "#918DB5"],
  green: ["#46573D", "#94A889"],
  gold: ["#76522A", "#C2934F"],
  clay: ["#7A4433", "#C98B75"],
  short: ["#263A52", "#7396B5"],
  deep: ["#0E1826", "#24384F"],
};
// Arches around the left edge, away from the text, which starts on the right. The number is half their width.
const ARCHES = [70, 118, 166];
const arch = (half: number) => `M${half} 300V${190 - half * 0.45}Q${half} ${130 - half * 0.7} 0 ${92 - half * 0.5}`;
// Place in % and size of each star.
const STARS = [
  [9, 8, 1.1],
  [31, 5, 0.8],
  [22, 21, 0.9],
  [52, 11, 1.1],
  [71, 4, 0.8],
  [90, 15, 1],
  [6, 36, 0.8],
];

// Coloured videos get a white light, the night ones a blue light.
const warm = computed(() => ["violet", "green", "gold", "clay"].includes(tone));
const blue = computed(() => (warm.value ? "255 255 255 / .34" : "156 203 255 / .4"));
const gold = computed(() => (warm.value ? "255 233 196 / .36" : "246 190 98 / .36"));
const style = computed(() => ({
  color: TONES[tone][0],
  background: `radial-gradient(70% 110% at 72% 35%, rgb(${blue.value}), rgb(${blue.value.split("/")[0]} / .168) 42%, transparent), radial-gradient(60% 80% at 20% 100%, rgb(${gold.value}), rgb(233 169 160 / .15) 42%, transparent), linear-gradient(${TONES[tone][0]}, ${TONES[tone][1]})`,
}));
</script>

<template>
  <div
    class="absolute inset-0 overflow-hidden rounded-[inherit] [container-type:size]"
    :style="style"
    aria-hidden="true"
  >
    <svg class="absolute inset-0 size-full" fill="#fff" fill-opacity=".5">
      <circle v-for="[x, y, size] in STARS" :key="x" :cx="`${x}%`" :cy="`${y}%`" :r="size" />
    </svg>
    <svg
      class="absolute bottom-0 left-0 h-[min(100cqh,105cqw)] overflow-visible"
      viewBox="0 0 300 300"
      fill="none"
      stroke="#fff"
    >
      <path
        v-for="(half, i) in ARCHES"
        :key="half"
        :d="arch(half)"
        :stroke-opacity="0.16 - i * 0.04"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    <svg class="absolute bottom-0 left-1/2 h-full w-[max(100%,150cqh)] -translate-x-1/2">
      <use href="/art/ridges.svg#r" width="100%" height="100%" />
    </svg>
  </div>
</template>
