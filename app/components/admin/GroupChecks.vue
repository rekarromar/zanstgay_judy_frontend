<!-- <AdminGroupChecks v-model="cohortIds" /> → choose the groups of a teacher -->
<script setup lang="ts">
const auth = useAdminAuthStore();
const ids = defineModel<string[]>({ required: true });
const set = (id: string, on?: boolean) => (ids.value = on ? [...ids.value, id] : ids.value.filter((one) => one !== id));
</script>

<template>
  <fieldset class="min-w-0">
    <legend class="mb-1 text-[14px] font-semibold">{{ $t("admin.menu.groups") }}</legend>
    <label
      v-for="row in auth.context.cohorts"
      :key="row.id"
      class="flex min-h-11 cursor-pointer items-center gap-3 border-b border-line text-[15px] last:border-0"
    >
      <AdminCheck :model-value="ids.includes(row.id)" :label="row.name" @update:model-value="set(row.id, $event)" />
      {{ row.name }}
    </label>
    <p v-if="!auth.context.cohorts.length" class="text-[14px] text-mut">{{ $t("admin.no_group_yet") }}</p>
  </fieldset>
</template>
