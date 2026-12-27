<script setup lang="ts">
import type { Teacher } from "~~/shared/types/admin";

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
const id = String(useRoute().params.id);
const auth = useAdminAuthStore();
const api = useApi();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<Teacher[]>("/admin/teachers");
const teacher = computed(() => data.value?.find((row) => row.id === id));
useHead({ title: () => teacher.value?.name ?? t("admin.teachers.title") });
const form = reactive({ name: "", bio: "" });
watch(teacher, (row) => row && Object.assign(form, { name: row.name, bio: row.bio ?? "" }), { immediate: true });
const removing = ref(false);

async function save() {
  const body = { name: form.name.trim(), bio: form.bio };
  if (await run(() => api.patch(`/admin/teachers/${id}`, body), t("common.saved"))) await refresh();
}

async function remove() {
  if (await run(() => api.delete(`/admin/teachers/${id}`), t("admin.deleted"))) await navigateTo("/admin/teachers");
}
</script>

<template>
  <div>
    <AdminHead
      :title="teacher?.name ?? $t('admin.teachers.title')"
      back="/admin/teachers"
      :back-text="$t('admin.teachers.title')"
    >
      <AdminProgramSelect />
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[500px] rounded-2xl" />
    <UiEmpty v-else-if="!teacher" icon="users" :text="$t('admin.nothing_found')" />
    <div v-else class="grid items-start gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <AdminTeacherSubjects :teacher="teacher" :teachers="data!" @done="refresh()" />
      <div class="space-y-4 md:space-y-6 max-xl:-order-1">
        <AdminCard :title="$t('admin.teachers.info')" :text="$t('admin.teachers.info_text')">
          <form class="mt-4 space-y-4" @submit.prevent="save">
            <UiInput v-model="form.name" small required icon="user" :maxlength="120" :label="$t('admin.name')" />
            <UiInput v-model="form.bio" small :rows="3" :maxlength="1000" :label="$t('admin.plan.about')" />
            <div class="flex gap-2">
              <UiButton type="submit" size="md" :loading="busy">{{ $t("common.save") }}</UiButton>
              <UiButton size="md" variant="danger" class="ms-auto" @click="removing = true">
                {{ $t("admin.delete") }}
              </UiButton>
            </div>
          </form>
        </AdminCard>
        <AdminTeacherAccount v-if="auth.can('owner')" :teacher="teacher" :teachers="data!" @done="refresh()" />
      </div>
    </div>
    <AdminConfirm
      v-model="removing"
      :title="$t('admin.delete_title', { name: teacher?.name })"
      :text="$t('admin.teachers.delete_text')"
      :action="$t('admin.delete')"
      :busy="busy"
      @confirm="remove"
    />
  </div>
</template>
