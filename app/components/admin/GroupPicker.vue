<!-- <AdminGroupPicker @change="…" /> → the groups of the program as buttons; the chosen one gets the changes -->
<script setup lang="ts">
const emit = defineEmits<{ change: [id: string] }>();
const auth = useAdminAuthStore();
</script>

<template>
  <section class="mb-4 rounded-2xl glass-card p-4 md:px-6 md:py-5">
    <h2 id="release-group" class="text-[16px] font-bold">{{ $t("access.which") }}</h2>
    <div class="mt-3 flex flex-wrap gap-2" role="group" aria-labelledby="release-group">
      <button
        v-for="row in auth.groups"
        :key="row.id"
        type="button"
        class="flex min-h-[52px] items-center gap-2.5 rounded-xl border-2 px-4 py-2 text-start max-sm:w-full"
        :class="row.id === auth.cohortId ? 'border-acc bg-wash text-acc' : 'border-line hover:bg-wash/60'"
        :aria-pressed="row.id === auth.cohortId"
        @click="row.id !== auth.cohortId && emit('change', row.id)"
      >
        <Icon
          :name="row.id === auth.cohortId ? 'lucide:circle-check' : 'lucide:users'"
          class="shrink-0 text-[20px]"
          :class="row.id !== auth.cohortId && 'text-mut'"
        />
        <span class="min-w-0">
          <b class="block text-[15px] font-semibold leading-6">{{ row.name }}</b>
          <span class="block text-[13px] leading-5 text-mut">{{ $t(`admin.groups.state.${row.status}`) }}</span>
        </span>
      </button>
    </div>
    <p v-if="auth.cohort" class="mt-3 text-[14px] text-mut" role="status">
      {{ $t("access.onlyFor", { group: auth.cohort.name }) }}
    </p>
  </section>
</template>
