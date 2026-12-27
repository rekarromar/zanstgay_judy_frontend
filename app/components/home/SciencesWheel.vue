<!-- <HomeSciencesWheel :fields="fields" active="quran" @pick="open" /> → one petal for each science; petals grow towards the mouse and the middle shows the name -->
<script setup lang="ts">
const text = useHomeText();
const { fields, active } = defineProps<{
  fields: Array<{ id: string; name: string; sciences: string[] }>;
  active: string;
}>();
const emit = defineEmits<{ pick: [id: string] }>();

const petals = computed(() =>
  fields.flatMap((field) => field.sciences.map((science) => ({ science, field: field.id, fieldName: field.name }))),
);
const step = computed(() => 360 / petals.value.length);
const angleOf = (i: number) => 4 + i * step.value;

// The angle of the mouse around the middle; null when it is away.
const mouse = ref<number | null>(null);

function move(event: PointerEvent) {
  const rect = (event.currentTarget as Element).getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 600 - 300;
  const y = ((event.clientY - rect.top) / rect.height) * 600 - 300;
  const distance = Math.hypot(x, y);
  mouse.value = distance > 92 && distance < 300 ? (Math.atan2(x, -y) * 180) / Math.PI : null;
}

// How many degrees a petal is away from the mouse.
function away(i: number) {
  const gap = Math.abs(angleOf(i) - mouse.value!) % 360;
  return Math.min(gap, 360 - gap);
}

const nearest = computed(() =>
  mouse.value === null ? -1 : petals.value.reduce((best, _, i) => (away(i) < away(best) ? i : best), 0),
);
const named = computed(() => petals.value[nearest.value]);

// Petals of the open field are longer; near the mouse they reach for the gold ring.
function lookOf(field: string, i: number) {
  const length = field === active ? 174 : 152;
  const near = mouse.value === null ? 0 : Math.max(0, 1 - away(i) / 40);
  return {
    fill: fieldColor(field),
    transform: `scaleY(${(length + (184 - length) * near) / 152})`,
    opacity: mouse.value === null || i === nearest.value ? 1 : 0.45 + near * 0.35,
  };
}

function pick() {
  if (named.value) emit("pick", named.value.field);
}
</script>

<template>
  <svg
    viewBox="0 0 600 600"
    class="block w-full cursor-pointer touch-pan-y"
    role="img"
    :aria-label="text('sciences_title', { count: num(petals.length), fields: num(fields.length) })"
    @pointermove="move"
    @pointerdown="move"
    @pointerleave="$event.pointerType === 'mouse' && (mouse = null)"
    @click="pick"
  >
    <circle cx="300" cy="300" r="298" fill="var(--paper)" />
    <circle cx="300" cy="300" r="286" fill="none" stroke="#C2934F" stroke-opacity=".35" />
    <g v-for="(petal, i) in petals" :key="i" :transform="`rotate(${angleOf(i)} 300 300)`">
      <path
        class="petal"
        :style="lookOf(petal.field, i)"
        d="M300 200C286 170 281 118 300 48C319 118 314 170 300 200Z"
      />
    </g>
    <circle cx="300" cy="300" r="92" fill="var(--pri)" />
    <circle cx="300" cy="300" r="83" fill="none" stroke="#fff" stroke-opacity=".35" />
    <foreignObject v-if="named" x="226" y="226" width="148" height="148">
      <div :key="nearest" class="name">
        <b>{{ named.science }}</b>
        <span>{{ named.fieldName }}</span>
      </div>
    </foreignObject>
    <template v-else>
      <text x="300" y="306" text-anchor="middle" font-size="50" font-weight="600" fill="#fff">
        {{ num(petals.length) }}
      </text>
      <text x="300" y="336" text-anchor="middle" font-size="15" fill="#fff" class="max-md:[font-size:26px]">
        {{ text("science") }}
      </text>
    </template>
  </svg>
</template>

<style scoped>
.petal {
  transform-origin: 300px 200px;
  transition:
    transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 0.35s;
}
.name {
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #fff;
  animation: pop 0.25s ease-out;
}
.name b {
  font-size: 23px;
  font-weight: 600;
  line-height: 1.4;
}
.name span {
  margin-top: 4px;
  font-size: 14px;
  opacity: 0.8;
}
@media (width < 768px) {
  .name b {
    font-size: 27px;
    line-height: 1.3;
  }
  .name span {
    font-size: 20px;
  }
}
</style>
