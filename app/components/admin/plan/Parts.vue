<!-- <AdminPlanParts v-model="stageId" :parts="stages" level="قۆناغ" @add="…" @edit="…" @sort="…" /> → row of stages or terms: choose, add, edit and drag -->
<script setup lang="ts">
import type { PlanNode } from "~~/shared/types/admin";

const { parts } = defineProps<{ parts: PlanNode[]; level: string }>();
const emit = defineEmits<{ add: []; edit: [id: string]; sort: [ids: string[]] }>();
const chosen = defineModel<string>();
// A copy that changes while a part is dragged; new data puts the saved order back.
const rows = ref<PlanNode[]>([]);
watch(
  () => parts,
  () => (rows.value = [...parts]),
  { immediate: true },
);
</script>

<template>
  <div class="flex items-start gap-3">
    <b class="w-14 shrink-0 text-[14px] font-semibold leading-[44px] text-mut">{{ level }}</b>
    <div class="flex min-w-0 flex-1 flex-wrap gap-2" role="group" :aria-label="level">
      <div
        v-for="(row, i) in rows"
        :key="row.id"
        :data-sort="i"
        class="flex min-h-[44px] items-center rounded-[10px] text-[14.5px] font-semibold"
        :class="row.id === chosen ? 'bg-pri text-white' : 'bg-card ring-1 ring-field hover:bg-wash'"
      >
        <AdminGrip
          v-if="row.id === chosen && rows.length > 1"
          class="ps-2.5 !text-white/80"
          :index="i"
          :label="row.name"
          @move="(from, to) => (rows = moved(rows, from, to))"
          @drop="
            emit(
              'sort',
              rows.map((part) => part.id),
            )
          "
        />
        <button
          type="button"
          class="min-h-[44px] px-4"
          :class="row.id === chosen && '!px-2.5'"
          :aria-pressed="row.id === chosen"
          @click="chosen = row.id"
        >
          {{ row.name }}
        </button>
        <button
          v-if="row.id === chosen"
          type="button"
          class="grid min-h-[44px] w-10 place-items-center rounded-e-[10px] border-s border-white/25 hover:bg-white/15"
          :aria-label="$t('admin.plan.edit_part', { name: row.name })"
          :title="$t('admin.plan.edit_part', { name: row.name })"
          @click="emit('edit', row.id)"
        >
          <Icon name="lucide:pencil" class="text-[16px]" />
        </button>
      </div>
      <button
        type="button"
        class="flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-dashed border-field px-3.5 text-[14px] font-semibold text-acc hover:bg-wash"
        @click="emit('add')"
      >
        <Icon name="lucide:plus" class="text-[17px]" />
        {{ $t("admin.plan.add_level", { level }) }}
      </button>
    </div>
  </div>
</template>
