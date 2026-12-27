<!-- <HomeTilt><CertificateCard /></HomeTilt> → what is inside turns softly towards the mouse, like paper in the hand -->
<script setup lang="ts">
const MOST = 9;
const turn = reactive({ x: 0, y: 0 });
const motion = usePreferredReducedMotion();

function move(event: PointerEvent) {
  if (event.pointerType !== "mouse" || motion.value === "reduce") return;
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  turn.y = ((event.clientX - rect.left) / rect.width - 0.5) * 2 * MOST;
  turn.x = (0.5 - (event.clientY - rect.top) / rect.height) * 2 * MOST;
}
</script>

<template>
  <div @pointermove="move" @pointerleave="Object.assign(turn, { x: 0, y: 0 })">
    <div
      class="transition-transform duration-300 ease-out"
      :style="turn.x || turn.y ? { transform: `perspective(1000px) rotateX(${turn.x}deg) rotateY(${turn.y}deg)` } : {}"
    >
      <slot />
    </div>
  </div>
</template>
