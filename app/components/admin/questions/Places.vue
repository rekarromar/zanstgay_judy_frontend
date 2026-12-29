<!-- <AdminQuestionsPlaces :places="places" /> → tabs of the question bank: stage, term, then its subjects, books or last exam -->
<script setup lang="ts">
const { places } = defineProps<{ places: ReturnType<typeof useQuestionBanks> }>();
const { stages, stage, parts, term, kinds, kind, banks, current, choose } = places;
const { t } = useI18n();
const ICONS = { subject: "play", book: "book-open", final: "award" };
const tabs = computed(() =>
  kinds.value.map((value) => ({ value, icon: ICONS[value], label: t(`admin.questions.of_${value}`) })),
);
const bar = ref<HTMLElement | null>(null);
watch(
  () => current.value?.value,
  () => fadeBelow(bar.value),
  { flush: "post" },
);
</script>

<template>
  <div ref="bar" class="mb-4 md:mb-6">
    <AdminTermFilter v-model:stage="stage" v-model:term="term" :stages="stages" :terms="parts" class="!mb-4" />
    <UiTabs v-if="tabs.length > 1" v-model="kind" class="mb-4" :tabs="tabs" />
    <div
      v-if="kind !== 'final'"
      class="flex gap-2 max-md:-mx-4 max-md:overflow-x-auto max-md:px-4 max-md:py-1 md:flex-wrap"
      role="tablist"
      :aria-label="$t('admin.questions.bank')"
    >
      <button
        v-for="row in banks"
        :key="row.value"
        type="button"
        role="tab"
        class="flex min-h-[48px] shrink-0 items-center gap-2.5 rounded-xl py-1.5 pe-3.5 ps-2.5 text-[14.5px] font-semibold transition disabled:opacity-60"
        :class="row === current ? 'bg-wash text-acc ring-2 ring-pri' : 'bg-card ring-1 ring-field hover:bg-wash'"
        :aria-selected="row === current"
        @click="choose(row)"
      >
        <UiSubjectIcon v-if="row.subject" size="small" :subject="row.subject" />
        <Icon v-else name="lucide:book" class="text-[18px] text-gold" />
        {{ row.label }}
        <span class="text-[13px] font-normal text-mut">({{ num(row.count) }})</span>
      </button>
    </div>
  </div>
</template>
