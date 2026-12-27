<!-- <HomeLogo :play="play" alt="زانستگەی جودی" /> → the written name; a glass edge shows around the letters under the mouse -->
<script setup lang="ts">
const { play } = defineProps<{ play: boolean; alt: string }>();
const OPENING_MS = 5600;

const mouse = reactive({ x: 0, y: 0, over: false });
// The edge waits until the name is fully written.
const written = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
onMounted(() => (timer = setTimeout(() => (written.value = true), play ? OPENING_MS : 0)));
onBeforeUnmount(() => clearTimeout(timer));

function move(event: PointerEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  Object.assign(mouse, { x: event.clientX - rect.left, y: event.clientY - rect.top, over: true });
}
</script>

<template>
  <div class="relative" @pointermove="move" @pointerdown="move" @pointerleave="mouse.over = false">
    <img
      :key="String(play)"
      :src="play ? '/art/logo-writing.svg#play' : '/art/logo-writing.svg'"
      :alt="alt"
      class="w-full [filter:drop-shadow(0_0_17px_rgb(143_199_255/.75))_drop-shadow(0_0_4px_rgb(255_255_255/.5))]"
      :class="play && 'animate-[bloom_1.6s_ease-out_5.1s_backwards]'"
    />
    <img
      src="/art/logo-glass.svg"
      alt=""
      class="glass-edge"
      :class="mouse.over && written ? 'opacity-100' : 'opacity-0'"
      :style="{ '--x': `${mouse.x}px`, '--y': `${mouse.y}px` }"
    />
  </div>
</template>

<style scoped>
/* Only the part near the mouse is seen. */
.glass-edge {
  position: absolute;
  inset: 0;
  width: 100%;
  pointer-events: none;
  transition: opacity 0.4s;
  mask-image: radial-gradient(circle 110px at var(--x) var(--y), #000 35%, transparent);
}
</style>
