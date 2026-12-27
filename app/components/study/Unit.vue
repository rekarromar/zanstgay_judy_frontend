<!-- <StudyUnit :section="section" :number="1" :current="id" :link="link" /> → one section of a subject: its steps in order, joined by a line -->
<script setup lang="ts">
import { NuxtLink } from "#components";
import type { Row } from "~/utils/lessons";
import type { SectionView } from "~~/shared/types/study";

const { section, current } = defineProps<{
  section: SectionView;
  number: number;
  current?: string;
  link: (row: Row) => string | undefined;
}>();
const textOf = useRowText();
const nameOf = useSectionName();
const open = defineModel<boolean>("open");
const done = computed(() => doneIn(section.rows));
const finished = computed(() => section.rows.length > 0 && done.value === section.rows.length);
const stateOf = (row: Row) => rowState(row, row.id === current);
const TONES = {
  done: "info",
  now: "gold",
  open: "info",
  not_opened: "off",
  locked: "off",
  waiting: "gold",
  failed: "clay",
  closed: "off",
} as const;
</script>

<template>
  <UiCard flush class="overflow-hidden">
    <button
      type="button"
      class="flex w-full items-center gap-4 p-5 text-start md:px-7"
      :aria-expanded="open"
      @click="open = !open"
    >
      <UiArch class="w-11" :width="44" :height="54" :value="section.rows.length ? done / section.rows.length : 0">
        <Icon v-if="finished" name="lucide:check" class="mt-2 text-[20px] text-white" />
        <Icon v-else-if="section.state !== 'open'" name="lucide:lock" class="mt-2 text-[18px] text-mut" />
        <b v-else class="mt-2 text-[18px]">{{ num(number) }}</b>
      </UiArch>
      <span class="min-w-0 flex-1">
        <b class="block text-h3 font-bold leading-9">{{ nameOf(section, number) }}</b>
        <span class="block text-[15px] leading-6 text-mut">
          {{
            section.state === "open"
              ? $t("study.steps_done", { done: num(done), total: num(section.rows.length) })
              : $t(`study.section_${section.state}`)
          }}
        </span>
      </span>
      <Icon
        name="lucide:chevron-down"
        class="shrink-0 text-[22px] text-mut transition duration-300"
        :class="open && 'rotate-180'"
      />
    </button>
    <UiExpand :open="!!open">
      <ol class="border-t border-line px-2 py-3 md:px-4">
        <li v-for="(row, i) in section.rows" :key="row.id" class="relative">
          <span
            v-if="i < section.rows.length - 1"
            class="absolute start-[31px] top-1/2 h-full w-0.5"
            :class="stateOf(row) === 'done' ? 'bg-pri' : 'bg-line'"
          />
          <component
            :is="link(row) ? NuxtLink : 'div'"
            :to="link(row)"
            class="flex min-h-[76px] items-center gap-4 rounded-2xl px-3 py-2.5"
            :class="row.id === current ? 'bg-goldbg/50' : link(row) && 'hover:bg-wash/60'"
          >
            <StudyMark
              :state="stateOf(row)"
              :exam="row.kind === 'exam'"
              :number="row.kind === 'lesson' ? row.number : undefined"
            />
            <span class="min-w-0 flex-1">
              <b
                class="block text-h4 font-semibold leading-7 [overflow-wrap:anywhere]"
                :class="isClosed(stateOf(row)) && 'text-mut'"
              >
                {{ row.title }}
              </b>
              <span class="block text-[15px] leading-6 text-mut">
                {{ row.kind === "lesson" ? $t("study.lesson_number", { number: num(row.number) }) : $t("study.quiz") }}،
                {{ textOf(row) }}
              </span>
            </span>
            <UiVideoCover
              v-if="row.kind === 'lesson' && row.videoId"
              plain
              class="w-[92px] max-md:hidden"
              :video-id="row.videoId"
            />
            <span
              v-if="row.id === current"
              class="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-pri px-4 text-[15px] font-semibold text-white"
            >
              {{ $t("study.enter_short") }}
              <Icon name="lucide:chevron-left" class="text-[18px]" />
            </span>
            <UiChip v-else-if="!['open', 'not_opened', 'locked'].includes(stateOf(row))" :tone="TONES[stateOf(row)]">
              {{ $t(`state.${stateOf(row)}`) }}
            </UiChip>
            <Icon v-else-if="link(row)" name="lucide:chevron-left" class="shrink-0 text-[20px] text-mut" />
          </component>
        </li>
      </ol>
    </UiExpand>
  </UiCard>
</template>
