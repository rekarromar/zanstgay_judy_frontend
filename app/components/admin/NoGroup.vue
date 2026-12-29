<script setup lang="ts">
const auth = useAdminAuthStore();
</script>

<template>
  <UiEmpty icon="users" :text="$t(auth.can('manager') ? 'desk.noGroup' : 'desk.noGroupTeacher')">
    <UiButton v-if="auth.can('manager')" size="md" icon="plus" to="/admin/groups/new">
      {{ $t("admin.groups.new") }}
    </UiButton>
  </UiEmpty>
</template>
