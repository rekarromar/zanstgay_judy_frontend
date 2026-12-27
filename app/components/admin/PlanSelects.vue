<!-- <AdminPlanSelects v-model:stage="stageId" v-model:term="termId" :stages="stages" :terms="terms" /> → narrows a list to a stage and a term -->
<script setup lang="ts">
interface Part {
  id: string;
  name: string;
}
defineProps<{ stages: Part[]; terms: Part[] }>();
const stage = defineModel<string>("stage");
const term = defineModel<string>("term");
const options = (parts: Part[]) => parts.map((part) => ({ value: part.id, label: part.name }));
</script>

<template>
  <div class="grid grid-cols-2 gap-2.5 max-md:w-full md:w-[380px]">
    <UiSelect
      v-model="stage"
      small
      :aria-label="$t('admin.places.stage')"
      :options="[{ value: '', label: $t('admin.places.all_stages') }, ...options(stages)]"
    />
    <UiSelect
      v-model="term"
      small
      :disabled="!terms.length"
      :aria-label="$t('admin.term')"
      :options="[{ value: '', label: $t('admin.places.all_terms') }, ...options(terms)]"
    />
  </div>
</template>
