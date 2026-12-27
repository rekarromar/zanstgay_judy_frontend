<!-- <StudyPath :stages="data.nodes" :to="`${base}/plan`" /> → how far the learner is in every stage -->
<script setup lang="ts">
import type { NodeView } from "~~/shared/types/study";

defineProps<{ stages: NodeView[]; to: string }>();
const done = (stage: NodeView) => (stage.passed ? 100 : stage.progress * 100);
</script>

<template>
  <UiCard>
    <h2 class="text-h3 font-bold">{{ $t("study.path") }}</h2>
    <ul class="mt-3 space-y-4">
      <li v-for="stage in stages" :key="stage.id">
        <p class="mb-2 flex items-center justify-between gap-3 text-[15px] leading-6">
          <b class="font-semibold">{{ stage.name }}</b>
          <span class="text-mut">{{ percent(done(stage)) }}</span>
        </p>
        <UiProgressBar :value="done(stage)" :label="stage.name" />
      </li>
    </ul>
    <NuxtLink :to="to" class="mt-4 inline-block text-[15px] font-semibold text-acc hover:underline">
      {{ $t("study.all_plan") }}
    </NuxtLink>
  </UiCard>
</template>
