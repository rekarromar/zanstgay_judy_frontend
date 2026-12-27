<!-- <JoinGroupCard :group="invite.cohort" :modes="invite.modes" /> → night card with the facts of a group -->
<script setup lang="ts">
import type { JoinCohort, JoinMode } from "~/components/join/types";

const { group, modes } = defineProps<{ group: JoinCohort; modes: JoinMode[] }>();
const { t } = useI18n();
const parts = computed(() =>
  group.stage === null
    ? t("join.fact_stages", { stages: num(group.stages) })
    : t("join.fact_terms", { stage: group.stage, terms: num(group.terms) }),
);
// Long programs are told in years.
const length = computed(() => {
  const months = group.months ?? 0;
  const inYears = months > 24 && months % 12 === 0;
  return inYears ? t("join.fact_years", { years: num(months / 12) }) : t("join.fact_months", { months: num(months) });
});
const facts = computed(() => [
  { icon: "book-open", text: parts.value },
  ...(group.months ? [{ icon: "clock", text: length.value }] : []),
  { icon: "calendar", text: t("join.fact_day") },
  ...modes
    .filter((mode) => mode.capacity)
    .slice(0, 1)
    .map((mode) => ({
      icon: "users",
      text: t(`join.places_${mode.mode}`, { taken: num(mode.taken), capacity: num(mode.capacity) }),
    })),
]);
</script>

<template>
  <aside class="relative h-fit overflow-hidden rounded-[20px] p-5 pt-[38px] text-white md:p-7 md:pb-[22px]">
    <UiScene />
    <div class="relative">
      <UiStar :size="26" halo class="max-md:ms-0" />
      <h2 class="mb-2.5 mt-3 text-h3 font-bold">{{ group.name }}</h2>
      <p
        v-for="fact in facts"
        :key="fact.icon"
        class="mb-3 flex h-[46px] items-center gap-3 rounded-xl glass-flat px-3.5 text-[15px] font-semibold last:mb-0"
      >
        <Icon :name="`lucide:${fact.icon}`" class="text-[20px]" />
        {{ fact.text }}
      </p>
    </div>
  </aside>
</template>
