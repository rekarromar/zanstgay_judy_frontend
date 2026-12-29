<!-- <AdminTermFilter v-model:stage="stageId" v-model:term="nodeId" :stages="stages" :terms="stageTerms" /> → pick a stage, then one of its terms -->
<script setup lang="ts">
interface Term {
  id: string;
  name: string;
  status?: string;
}
defineProps<{ stages: Array<{ id: string; name: string }>; terms: Term[] }>();
const stage = defineModel<string>("stage");
const term = defineModel<string>("term");
const bar = ref<HTMLElement | null>(null);
watch(term, () => fadeBelow(bar.value), { flush: "post" });
</script>

<template>
  <div ref="bar" class="mb-4 md:mb-6">
    <AdminTabs v-model="stage" inside :tabs="stages.map((row) => ({ value: row.id, label: row.name }))" />
    <div v-if="terms.length" class="mt-4 flex flex-wrap gap-2" role="group" :aria-label="$t('admin.term')">
      <button
        v-for="row in terms"
        :key="row.id"
        type="button"
        class="flex min-h-[44px] items-center gap-2.5 rounded-[10px] px-4 text-[14.5px] font-semibold transition"
        :class="row.id === term ? 'bg-pri text-white' : 'bg-card text-ink ring-1 ring-field hover:bg-wash'"
        :aria-pressed="row.id === term"
        @click="term = row.id"
      >
        {{ row.name }}
        <span
          v-if="row.status"
          class="text-[12.5px] font-normal"
          :class="row.id === term ? 'text-white/80' : 'text-mut'"
        >
          {{ $t(`admin.releases.${row.status === "hidden" ? "hidden" : "open"}`) }}
        </span>
      </button>
    </div>
  </div>
</template>
