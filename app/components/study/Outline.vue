<!-- <StudyOutline :item="item" :base="base" :lesson-id="id" /> → every section and lesson of a subject beside the video; the open lesson is marked -->
<script setup lang="ts">
import { NuxtLink } from "#components";
import type { Item } from "~~/shared/types/study";

const { item, lessonId } = defineProps<{ item: Item; base: string; lessonId: string }>();
const textOf = useRowText();
const nameOf = useSectionName();
const sections = computed(() => item.sections ?? []);
const open = ref(new Set<string>());
watch(
  () => lessonId,
  (id) => {
    const here = sections.value.find((section) => section.rows.some((row) => row.id === id));
    if (here) open.value.add(here.id);
  },
  { immediate: true },
);
const toggle = (id: string) => (open.value.has(id) ? open.value.delete(id) : open.value.add(id));

// Show the open lesson inside the list, without moving the page.
const list = ref<HTMLElement | null>(null);
onMounted(() => {
  const row = list.value?.querySelector<HTMLElement>("[aria-current]");
  if (row && list.value) list.value.scrollTop = row.offsetTop - list.value.clientHeight / 3;
});

const CIRCLES = {
  done: "bg-pri text-white",
  now: "bg-goldbg text-gold",
  open: "bg-wash text-acc",
  not_opened: "bg-sand text-mut",
  locked: "bg-sand text-mut",
  waiting: "bg-goldbg text-gold",
  failed: "bg-claybg text-clay",
  closed: "bg-sand text-mut",
};
</script>

<template>
  <UiCard flush class="overflow-hidden">
    <header class="border-b border-line p-5">
      <h2 class="text-h4 font-bold leading-7">{{ $t("study.outline") }}</h2>
      <p class="mt-1 text-[15px] text-mut">
        {{ $t("study.lessons_done", { done: num(item.lessonsDone), total: num(item.lessonsTotal) }) }}
      </p>
      <UiProgressBar
        :value="item.passed ? 100 : item.progress * 100"
        :color="fieldColor(item.field)"
        class="mt-2"
        :label="item.title"
      />
    </header>
    <nav ref="list" class="relative overflow-y-auto [scrollbar-width:thin] xl:max-h-[calc(100dvh-270px)]">
      <section v-for="(section, i) in sections" :key="section.id" class="border-b border-line last:border-0">
        <button
          type="button"
          class="flex min-h-[56px] w-full items-center gap-3 px-5 py-2 text-start hover:bg-wash/50"
          :aria-expanded="open.has(section.id)"
          @click="toggle(section.id)"
        >
          <b class="min-w-0 flex-1 text-body font-bold leading-7">{{ nameOf(section, i + 1) }}</b>
          <span class="shrink-0 text-[14px] text-mut">
            {{ $t("study.of", { done: num(doneIn(section.rows)), total: num(section.rows.length) }) }}
          </span>
          <Icon
            name="lucide:chevron-down"
            class="shrink-0 text-[19px] text-mut transition duration-300"
            :class="open.has(section.id) && 'rotate-180'"
          />
        </button>
        <UiExpand :open="open.has(section.id)">
          <component
            :is="rowLink(base, item.id, row) ? NuxtLink : 'div'"
            v-for="row in section.rows"
            :key="row.id"
            :to="rowLink(base, item.id, row)"
            class="flex min-h-[58px] items-center gap-3 border-s-[3px] px-5 py-2.5"
            :class="row.id === lessonId ? 'border-pri bg-wash' : 'border-transparent hover:bg-wash/50'"
            :aria-current="row.id === lessonId ? 'page' : undefined"
          >
            <span
              class="grid size-8 shrink-0 place-items-center rounded-full text-[14px] font-semibold"
              :class="CIRCLES[rowState(row, row.id === lessonId)]"
            >
              <template v-if="row.kind === 'lesson' && rowState(row) === 'open' && row.id !== lessonId">
                {{ num(row.number) }}
              </template>
              <Icon v-else-if="row.kind === 'exam' && rowState(row) === 'open'" name="lucide:clipboard-check" />
              <Icon v-else :name="`lucide:${ROW_ICONS[rowState(row, row.id === lessonId)]}`" />
            </span>
            <span class="min-w-0 flex-1">
              <b
                class="block text-[15px] font-semibold leading-6 [overflow-wrap:anywhere]"
                :class="isClosed(rowState(row)) && 'text-mut'"
              >
                {{ row.title }}
              </b>
              <span class="block text-[14px] leading-5 text-mut">{{ textOf(row) }}</span>
            </span>
          </component>
        </UiExpand>
      </section>
    </nav>
  </UiCard>
</template>
