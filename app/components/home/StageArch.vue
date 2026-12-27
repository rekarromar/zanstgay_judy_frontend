<!-- <HomeStageArch :width="360" :height="440" color="var(--acc)" track="var(--soft)" /> → outlined arch of one stage; stretches to its box; `level` (0 to 1) fills it with water -->
<script setup lang="ts">
const {
  width,
  height,
  inset = 0,
  level = 0,
} = defineProps<{ width: number; height: number; color: string; track: string; inset?: number; level?: number }>();
const id = useId();

// The arch inside a margin.
function arch(gap: number) {
  const w = width - gap * 2;
  const c = Math.min(0.6 * w, height);
  const x = (part: number) => (gap + w * part).toFixed(1);
  const y = (part: number) => (gap + c * part).toFixed(1);
  return `M${x(0)} ${height}V${y(1)}C${x(0)} ${y(0.42)} ${x(0.25)} ${y(0.1)} ${x(0.5)} ${y(0)}C${x(0.75)} ${y(0.1)} ${x(1)} ${y(0.42)} ${x(1)} ${y(1)}V${height}Z`;
}

// One wave, twice as wide as the arch, so it can slide without an end.
function wave(size: number) {
  const step = width / 4;
  const curves = Array.from({ length: 8 }, (_, i) => `q${step / 2} ${i % 2 ? size : -size} ${step} 0`).join("");
  return `M0 0${curves}V${height + 40}H0Z`;
}
</script>

<template>
  <svg
    class="absolute inset-0 size-full"
    :viewBox="`0 0 ${width} ${height}`"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <linearGradient :id="id" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#fff" style="stop-opacity: var(--arch-shine)" />
      <stop offset=".6" stop-color="#fff" stop-opacity="0" />
    </linearGradient>
    <path :d="arch(1)" :fill="track" :stroke="color" vector-effect="non-scaling-stroke" />
    <path :d="arch(1)" :fill="`url(#${id})`" />
    <clipPath :id="`${id}-arch`"><path :d="arch(1)" /></clipPath>
    <g :clip-path="`url(#${id}-arch)`">
      <g class="water" :style="{ transform: `translateY(${level ? height * (1 - level) : height + 20}px)` }">
        <path class="wave" :d="wave(height / 45)" :fill="color" fill-opacity=".16" />
        <path class="wave wave-back" :d="wave(height / 30)" :fill="color" fill-opacity=".16" />
      </g>
    </g>
    <path
      v-if="inset"
      :d="arch(inset)"
      fill="none"
      :stroke="color"
      stroke-opacity=".35"
      vector-effect="non-scaling-stroke"
    />
  </svg>
</template>

<style scoped>
.water {
  transition: transform 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.wave {
  animation: wave 5s linear infinite;
}
.wave-back {
  animation-duration: 8s;
  animation-direction: reverse;
}
@keyframes wave {
  to {
    transform: translateX(-50%);
  }
}
</style>
