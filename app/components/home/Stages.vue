<!-- <HomeStages :stages="stages" /> → the stages, side by side; each arch fills up to the mouse, a press keeps the level -->
<script setup lang="ts">
const text = useHomeText();
interface Stage {
  id: string;
  name: string;
  description: string;
  duration: string;
  sciences: number;
  highlights: string[];
  look: {
    color: string;
    star: string;
    track: string;
    text: string;
    small: number;
    medium: number;
    height: number;
  };
}

defineProps<{ stages: Stage[] }>();
// The arch under the mouse, and the levels kept by a press. A level goes from 0 (empty) to 1 (full).
const hover = ref<{ id: string; level: number } | null>(null);
const kept = reactive<Record<string, number>>({});

// How high the mouse is inside the arch.
function levelAt(event: MouseEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const level = (rect.bottom - event.clientY) / rect.height;
  // Near the top it counts as full.
  return level > 0.88 ? 1 : level;
}

function move(event: PointerEvent, id: string) {
  if (event.pointerType === "mouse") hover.value = { id, level: levelAt(event) };
}

const levelOf = (id: string) => (hover.value?.id === id ? hover.value.level : (kept[id] ?? 0));
</script>

<template>
  <div
    class="grid items-end"
    :class="stages.length > 3 ? 'gap-2 md:gap-4 xl:gap-6' : 'gap-4 xl:gap-10'"
    :style="{ gridTemplateColumns: `repeat(${Math.max(stages.length, 3)}, minmax(0, 1fr))` }"
  >
    <article
      v-for="(stage, i) in stages"
      :key="stage.id"
      class="relative flex cursor-pointer h-(--small) flex-col items-center text-center select-none md:h-(--medium) xl:h-(--large)"
      :style="{
        '--small': `${stage.look.small}px`,
        '--medium': `${stage.look.medium}px`,
        '--large': `${stage.look.height}px`,
      }"
      @pointermove="move($event, stage.id)"
      @pointerleave="hover = null"
      @click="kept[stage.id] = levelAt($event)"
    >
      <HomeStageArch
        :width="360"
        :height="stage.look.height"
        :inset="16"
        :color="stage.look.color"
        :track="stage.look.track"
        :level="levelOf(stage.id)"
        class="max-md:hidden"
      />
      <HomeStageArch
        :width="106"
        :height="stage.look.small"
        :color="stage.look.color"
        :track="stage.look.track"
        :level="levelOf(stage.id)"
        class="md:hidden"
      />
      <UiStar
        :size="24"
        :color="stage.look.star"
        :halo="levelOf(stage.id) === 1"
        class="relative mt-7 transition-transform duration-700 max-md:!size-3.5 md:mt-[62px]"
        :class="levelOf(stage.id) === 1 && 'scale-150 rotate-[135deg]'"
      />
      <b
        class="relative mt-1 text-[44px] font-semibold leading-[1.25] md:mt-[21px] md:text-[88px] md:leading-[1.2]"
        :class="stage.look.text"
      >
        {{ num(i + 1) }}
      </b>
      <div class="relative hidden w-full flex-1 flex-col items-center px-3 pb-8 md:flex">
        <h3 class="mt-2.5 text-h3 font-bold">{{ stage.name }}</h3>
        <p class="mt-px text-body text-mut">{{ stage.description }}</p>
        <ul
          class="flex flex-1 flex-col justify-center overflow-hidden text-[15px] leading-[33.500px]"
          :class="[
            i === 0 && '!justify-start md:max-xl:max-h-[34px]',
            // Narrow arches have no room for the list on a tablet.
            stages.length > 3 && 'max-xl:invisible max-xl:max-h-0',
          ]"
        >
          <li v-for="row in stage.highlights.slice(0, i ? undefined : 2)" :key="row">{{ row }}</li>
        </ul>
        <p class="mt-auto text-body font-semibold leading-7">{{ stage.duration }}</p>
        <p class="text-[15px] leading-[26px] text-mut">
          {{ text("sciences_count", { count: num(stage.sciences) }) }}
        </p>
      </div>
    </article>
  </div>
</template>
