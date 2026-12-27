<!-- <StudyMark state="done" :number="3" /> → round mark of a step: a check, its number, a lock… -->
<script setup lang="ts">
import type { RowState } from "~/utils/lessons";

defineProps<{ state: RowState; number?: number; exam?: boolean }>();
const COLORS: Record<RowState, string> = {
  done: "bg-pri text-white",
  now: "bg-goldbg text-gold ring-2 ring-gold/60",
  open: "bg-wash text-acc",
  not_opened: "bg-sand text-mut",
  locked: "bg-sand text-mut",
  waiting: "bg-goldbg text-gold",
  failed: "bg-claybg text-clay",
  closed: "bg-sand text-mut",
};
</script>

<template>
  <span
    class="relative z-10 grid size-10 shrink-0 place-items-center rounded-full text-[17px] font-bold"
    :class="COLORS[state]"
  >
    <Icon v-if="exam && !['done', 'failed'].includes(state)" name="lucide:clipboard-check" class="text-[19px]" />
    <template v-else-if="number && ['now', 'open'].includes(state)">{{ num(number) }}</template>
    <Icon v-else :name="`lucide:${ROW_ICONS[state]}`" class="text-[19px]" />
  </span>
</template>
