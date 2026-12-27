<!-- <AdminGroupSwitcher /> → changes the group for the whole panel -->
<script setup lang="ts">
const auth = useAdminAuthStore();
const open = ref(false);
const box = ref<HTMLElement | null>(null);
onClickOutside(box, () => (open.value = false));

function choose(id: string) {
  auth.choose(id);
  open.value = false;
}
</script>

<template>
  <div ref="box" class="relative shrink-0" @keydown.esc="open = false">
    <button
      type="button"
      class="flex h-11 min-w-[180px] items-center gap-2 rounded-[10px] bg-sand px-3.5 text-[14px] font-semibold"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="open = !open"
    >
      <UiStar :size="15" halo />
      <span class="max-w-[220px] flex-1 truncate text-start">{{ auth.cohort?.name ?? $t("admin.no_group") }}</span>
      <Icon name="lucide:chevron-down" class="text-[17px] text-mut" />
    </button>
    <ul
      v-if="open"
      role="listbox"
      class="absolute start-0 top-[50px] z-50 w-[270px] rounded-2xl border border-line bg-card p-1.5 shadow-2xl"
    >
      <li v-for="row in auth.context.cohorts" :key="row.id" role="option" :aria-selected="row.id === auth.cohortId">
        <button
          type="button"
          class="flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 text-start text-[14px] font-semibold hover:bg-wash"
          :class="row.id === auth.cohortId && 'bg-wash text-acc'"
          @click="choose(row.id)"
        >
          <span class="truncate">{{ row.name }}</span>
          <span class="shrink-0 text-[12.5px] font-normal text-mut">{{ $t(`admin.groups.state.${row.status}`) }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>
