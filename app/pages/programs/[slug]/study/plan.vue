<script setup lang="ts">
import type { NodeView } from "~~/shared/types/study";

definePageMeta({ layout: "app", middleware: "user-auth" });
const { t } = useI18n();
useHead({ title: () => t("tabs.plan") });

const { data, error, loading, refresh, base } = useStudy();
const route = useRoute();
const chosen = ref<string | null>(null);
const opened = ref(new Set<string>());
const stages = computed(() => data.value?.nodes ?? []);
watch(
  [stages, () => route.query.part],
  async ([rows, id]) => {
    if (!id || !rows.length) return;
    function contains(node: NodeView): boolean {
      return node.id === id || node.children.some(contains);
    }
    const found = rows.find(contains);
    if (!found) return;
    chosen.value = found.id;
    opened.value.add(String(id));
    await nextTick();
    if (import.meta.client) document.getElementById("part-" + id)?.scrollIntoView({ block: "start" });
  },
  { immediate: true },
);
const stage = computed(
  () =>
    stages.value.find((node) => node.id === chosen.value) ??
    stages.value.find((node) => node.state === "open" && !node.passed) ??
    stages.value.findLast((node) => node.passed) ??
    stages.value[0],
);
const terms = computed(() => (stage.value ? termsOf([stage.value]) : []));
const isOpen = (node: NodeView) => node.state === "open" || opened.value.has(node.id);
const wide = useMediaQuery("(width >= 768px)", { ssrWidth: 1440 });

const toggle = (id: string) => (opened.value.has(id) ? opened.value.delete(id) : opened.value.add(id));

// When a closed part opens.
function later(index: number) {
  const before = terms.value[index - 1];
  return before ? t(index === 1 ? "plan.after_done" : "plan.after", { name: before.name }) : t("plan.after_stage");
}
</script>

<template>
  <div class="wrap">
    <UiPageTitle
      :title="$t('tabs.plan')"
      :text="
        data
          ? $t('plan.text', { count: $t(`count.${Math.min(stages.length, 6)}`), level: data.levels[0]?.name })
          : undefined
      "
    />
    <UiLoadError v-if="error && !data" :error="error" @retry="refresh()" />
    <div v-else-if="loading || !data" class="space-y-8">
      <div class="flex items-end gap-6">
        <UiSkeleton
          v-for="i in 3"
          :key="i"
          class="flex-1 !rounded-b-none !rounded-t-[50%]"
          :style="{ height: `${180 + i * 50}px` }"
        />
      </div>
      <UiSkeleton class="h-96 !rounded-[20px]" />
    </div>
    <template v-else>
      <div class="flex items-end justify-center gap-[10px] md:gap-6">
        <button
          v-for="(node, i) in stages"
          :key="node.id"
          type="button"
          class="relative min-w-0 max-w-[370px] flex-1 text-center"
          :aria-pressed="stage?.id === node.id"
          @click="chosen = node.id"
        >
          <svg
            class="block w-full overflow-visible"
            :viewBox="wide ? `0 0 370 ${230 + i * 50}` : `0 0 107 ${150 + i * 30}`"
            aria-hidden="true"
          >
            <template v-for="[w, h, c] in [wide ? [370, 230 + i * 50, 222] : [107, 150 + i * 30, 64.2]]" :key="w">
              <path
                :d="`M1 ${h}V${c}C1 ${c! * 0.42} ${w! / 4} ${c! * 0.104} ${w! / 2} 1C${w! * 0.75} ${c! * 0.104} ${w! - 1} ${c! * 0.42} ${w! - 1} ${c}V${h}Z`"
                :class="
                  node.state === 'open'
                    ? 'fill-pri drop-shadow-[0_10px_16px_rgb(60_101_148/.45)]'
                    : 'fill-sand stroke-line'
                "
              />
              <path
                v-if="stage?.id === node.id && node.state !== 'open'"
                :d="`M1 ${h}V${c}C1 ${c! * 0.42} ${w! / 4} ${c! * 0.104} ${w! / 2} 1C${w! * 0.75} ${c! * 0.104} ${w! - 1} ${c! * 0.42} ${w! - 1} ${c}V${h}`"
                class="fill-none stroke-acc"
                stroke-width="2"
              />
            </template>
          </svg>
          <span
            class="absolute inset-x-1 top-[26px] flex flex-col items-center md:top-[57px]"
            :class="node.state === 'open' ? 'text-white' : 'text-mut'"
          >
            <Icon
              :name="`lucide:${node.passed ? 'check' : node.state === 'open' ? 'book-open' : node.state === 'locked' ? 'lock' : 'clock'}`"
              class="text-[22px] md:text-[30px]"
            />
            <b class="mt-1 text-[15px] font-bold leading-7 md:mt-2 md:text-h3">{{ node.name }}</b>
            <span class="text-[15px] leading-6" :class="node.state === 'open' && 'text-on-deep'">
              {{
                node.passed
                  ? $t("state.passed")
                  : node.state !== "open"
                    ? $t(`state.${node.state}`)
                    : wide
                      ? $t("plan.now_done", { percent: percent(node.progress * 100) })
                      : percent(node.progress * 100)
              }}
            </span>
          </span>
        </button>
      </div>

      <Transition
        mode="out-in"
        enter-active-class="transition duration-300 ease-out"
        leave-active-class="transition duration-150 ease-in"
        enter-from-class="translate-y-3 opacity-0"
        leave-to-class="opacity-0"
      >
        <div :key="stage?.id" class="mt-4 space-y-6 md:mt-8 md:space-y-8">
          <component
            :is="'section'"
            v-for="(node, i) in terms"
            :key="node.id"
            :id="`part-${node.id}`"
            class="scroll-mt-28 rounded-2xl md:rounded-[20px]"
            :class="node.state === 'open' ? 'glass-card' : 'glass-card-sand'"
          >
            <div v-if="node.state === 'open'" class="flex items-start gap-3 px-5 pt-5 md:px-7 md:pt-[30px]">
              <div class="flex-1">
                <h2 class="text-h2 font-bold">{{ node.name }}</h2>
                <p class="text-body text-mut">
                  {{
                    $t("plan.term_line", {
                      count: num(node.items.filter((item) => item.type === "subject").length),
                      months: num(node.months ?? 0),
                    })
                  }}
                </p>
              </div>
              <UiChip :tone="node.passed ? 'ok' : 'info'" class="mt-3 md:mt-[21px]">
                {{ $t(node.passed ? "state.passed" : "state.open") }}
              </UiChip>
            </div>
            <button
              v-else
              type="button"
              class="flex w-full items-center gap-4 p-5 text-start text-mut md:px-7 md:py-[28px]"
              :aria-expanded="isOpen(node)"
              @click="toggle(node.id)"
            >
              <Icon :name="`lucide:${node.state === 'locked' ? 'lock' : 'clock'}`" class="shrink-0 text-[24px]" />
              <span class="flex-1">
                <b class="block text-h3 font-bold leading-8">{{ node.name }}</b>
                <span class="text-[15px]">{{ later(i) }}</span>
              </span>
              <Icon
                name="lucide:chevron-down"
                class="text-[22px] transition duration-300"
                :class="isOpen(node) && 'rotate-180'"
              />
            </button>
            <UiExpand :open="isOpen(node)">
              <div class="px-5 pb-5 pt-4 md:px-7 md:pb-7 md:pt-5">
                <StudyTermItems :items="node.items" :base="base" />
                <NuxtLink
                  v-if="node.final"
                  :to="
                    node.final.state === 'locked' || node.final.state === 'not_opened'
                      ? undefined
                      : `${base}/exams/${node.final.id}`
                  "
                  class="mb-3 mt-5 flex items-center gap-4 rounded-xl bg-wash px-4 py-3.5"
                >
                  <Icon name="lucide:award" class="text-[22px] text-acc" />
                  <b class="flex-1 text-body font-semibold">{{ node.final.title }}</b>
                  <UiChip :tone="node.final.state === 'passed' ? 'ok' : 'off'">
                    {{ $t(`state.${node.final.state}`) }}
                  </UiChip>
                </NuxtLink>
              </div>
            </UiExpand>
          </component>
          <NuxtLink
            v-if="stage?.final"
            :to="
              stage.final.state === 'locked' || stage.final.state === 'not_opened'
                ? undefined
                : `${base}/exams/${stage.final.id}`
            "
            class="flex items-center gap-4 rounded-[20px] glass-card-sand p-5 md:p-7"
          >
            <Icon name="lucide:award" class="text-[28px] text-gold" />
            <span class="flex-1">
              <b class="block text-h4 font-bold">{{ stage.final.title }}</b>
              <span class="text-[15px] text-mut">
                {{ $t("study.questions", { count: num(stage.final.questions) }) }}
              </span>
            </span>
            <UiChip :tone="stage.final.state === 'passed' ? 'ok' : 'off'">
              {{ $t(`state.${stage.final.state}`) }}
            </UiChip>
          </NuxtLink>
          <UiButton v-if="stage?.passed" :to="`${base}/completed/${stage.id}`" icon="award">
            {{ $t("plan.stage_done") }}
          </UiButton>
        </div>
      </Transition>
    </template>
  </div>
</template>
