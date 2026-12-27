<!-- <AdminProgramSelect /> → changes the program for the whole panel; hidden when there is only one -->
<script setup lang="ts">
const auth = useAdminAuthStore();
const programId = computed({
  get: () => auth.program?.id ?? "",
  set: (id) => auth.chooseProgram(id),
});
</script>

<template>
  <UiSelect
    v-if="auth.context.programs.length > 1"
    v-model="programId"
    small
    class="w-full md:w-[230px]"
    :aria-label="$t('admin.programs.one')"
    :options="auth.context.programs.map((row) => ({ value: row.id, label: row.title }))"
  />
</template>
