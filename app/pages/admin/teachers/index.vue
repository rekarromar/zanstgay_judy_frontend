<script setup lang="ts">
import type { Teacher } from "~~/shared/types/admin";

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.teachers.title") });
const api = useApi();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<Teacher[]>("/admin/teachers");
const text = ref("");
const found = computed(() => (data.value ?? []).filter((row) => row.name.includes(text.value.trim())));
const adding = ref(false);
const name = ref("");

// A new teacher opens at once, to choose the subjects.
async function add() {
  const made = await run(() => api.post<{ id: string }>("/admin/teachers", { name: name.value.trim() }));
  if (made) await navigateTo(`/admin/teachers/${made.id}`);
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.teachers.title')" :text="$t('admin.teachers.text')">
      <UiButton size="md" icon="plus" @click="((name = ''), (adding = true))">{{ $t("admin.teachers.new") }}</UiButton>
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[360px] rounded-2xl" />
    <template v-else>
      <UiInput
        v-if="(data?.length ?? 0) > 6"
        v-model="text"
        small
        icon="search"
        class="mb-5 md:w-[300px]"
        :placeholder="$t('admin.find')"
      />
      <div class="grid gap-3 md:grid-cols-2 md:gap-4 2xl:grid-cols-3">
        <NuxtLink
          v-for="row in found"
          :key="row.id"
          :to="`/admin/teachers/${row.id}`"
          class="flex flex-col rounded-2xl glass-card p-5 transition-shadow hover:shadow-lg"
        >
          <span class="flex items-center gap-3">
            <UiAvatar soft :name="row.name" :size="48" />
            <span class="min-w-0 flex-1">
              <b class="block truncate text-[17px] font-bold leading-7">{{ row.name }}</b>
              <span class="block truncate text-[13.5px] text-mut">
                {{ $t("admin.plan.count", { count: num(row.subjects.length) }) }}
              </span>
            </span>
            <UiChip small :tone="row.staffId ? 'ok' : 'off'">
              {{ $t(row.staffId ? "admin.teachers.has_login" : "admin.teachers.no_login") }}
            </UiChip>
          </span>
          <span class="mt-4 flex flex-wrap gap-2">
            <span
              v-for="subject in row.subjects.slice(0, 4)"
              :key="subject.id"
              class="flex items-center gap-2 rounded-lg bg-wash/60 pe-2.5 text-[13.5px]"
            >
              <UiSubjectIcon size="small" :subject="subject" />
              {{ subject.title }}
            </span>
            <span v-if="row.subjects.length > 4" class="self-center text-[13.5px] text-mut">
              +{{ num(row.subjects.length - 4) }}
            </span>
            <span v-if="!row.subjects.length" class="text-[14px] text-clay">{{ $t("admin.teachers.no_subject") }}</span>
          </span>
        </NuxtLink>
      </div>
      <UiEmpty
        v-if="!found.length"
        icon="users"
        :text="$t(data?.length ? 'admin.nothing_found' : 'admin.teachers.empty')"
      />
    </template>
    <UiDialog v-model="adding" :title="$t('admin.teachers.new')" :text="$t('admin.teachers.new_text')">
      <form class="space-y-4" @submit.prevent="add">
        <UiInput v-model="name" small required icon="user" :maxlength="120" :label="$t('admin.name')" />
        <div class="grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" :loading="busy">{{ $t("admin.add") }}</UiButton>
          <UiButton size="form" variant="plain" @click="adding = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
