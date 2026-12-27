<!-- <AdminGrip :index="i" @move="(from, to) => …" @drop="save" /> → handle that drags its row inside a list whose rows have `data-sort`; arrow keys work too -->
<script setup lang="ts">
const { index, label } = defineProps<{ index: number; label: string }>();
const emit = defineEmits<{ move: [from: number, to: number]; drop: [] }>();
const grip = ref<HTMLElement | null>(null);
let moved = false;

// The row under the pointer takes the place of the dragged one.
function drag(event: PointerEvent) {
  const row = grip.value?.closest<HTMLElement>("[data-sort]");
  const other = document
    .elementsFromPoint(event.clientX, event.clientY)
    .map((element) => element.closest<HTMLElement>("[data-sort]"))
    .find((element) => element && element !== row && element.parentElement === row?.parentElement);
  if (!other) return;
  const to = Number(other.dataset.sort);
  if (!passedMiddle(event, row!.getBoundingClientRect(), other.getBoundingClientRect(), to > index)) return;
  moved = true;
  emit("move", index, to);
}

// Side by side the next one is on the left, because the page is right to left.
function passedMiddle(event: PointerEvent, own: DOMRect, other: DOMRect, forward: boolean) {
  if (Math.abs(own.top - other.top) < other.height / 2) {
    const middle = other.left + other.width / 2;
    return forward ? event.clientX <= middle : event.clientX >= middle;
  }
  const middle = other.top + other.height / 2;
  return forward ? event.clientY >= middle : event.clientY <= middle;
}

function stop() {
  window.removeEventListener("pointermove", drag);
  window.removeEventListener("pointerup", stop);
  window.removeEventListener("pointercancel", stop);
  if (moved) emit("drop");
  moved = false;
}

function start() {
  window.addEventListener("pointermove", drag);
  window.addEventListener("pointerup", stop);
  window.addEventListener("pointercancel", stop);
}
onBeforeUnmount(stop);

async function step(by: number) {
  const count = grip.value?.closest("[data-sort]")?.parentElement?.querySelectorAll(":scope > [data-sort]").length ?? 0;
  if (index + by < 0 || index + by >= count) return;
  emit("move", index, index + by);
  emit("drop");
  await nextTick();
  grip.value?.focus();
}
</script>

<template>
  <button
    ref="grip"
    type="button"
    class="shrink-0 cursor-grab touch-none text-mut hover:text-ink active:cursor-grabbing"
    :aria-label="$t('admin.move', { name: label })"
    @pointerdown.prevent="start"
    @keydown.up.prevent="step(-1)"
    @keydown.down.prevent="step(1)"
    @keydown.right.prevent="step(-1)"
    @keydown.left.prevent="step(1)"
    @click.stop
  >
    <Icon name="lucide:grip-vertical" class="!block text-[17px]" />
  </button>
</template>
