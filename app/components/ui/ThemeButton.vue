<!-- <UiThemeButton /> → moon or sun; opens the choice of light, dark and system -->
<script setup lang="ts">
const { mode } = useTheme();
const open = ref(false);
const box = ref<HTMLElement | null>(null);
onClickOutside(box, () => (open.value = false));
const MODES = [
  { key: "light", icon: "lucide:sun" },
  { key: "dark", icon: "lucide:moon" },
  { key: "system", icon: "lucide:monitor" },
] as const;

function choose(key: ThemeMode) {
  mode.value = key;
  open.value = false;
}
</script>

<template>
  <div ref="box" class="relative" @keydown.esc="open = false">
    <button
      type="button"
      class="grid size-[37px] place-items-center rounded-lg hover:opacity-75"
      :aria-label="$t('common.theme')"
      :aria-expanded="open"
      aria-haspopup="menu"
      @click="open = !open"
    >
      <Icon name="lucide:moon" class="!block text-[21px] dark:!hidden" />
      <Icon name="lucide:sun" class="!hidden text-[21px] dark:!block" />
    </button>
    <ul
      v-if="open"
      role="menu"
      class="absolute end-0 top-[46px] z-50 w-[160px] animate-[pop_.2s_ease-out] rounded-2xl border border-line bg-card p-1.5 text-ink shadow-2xl"
    >
      <li v-for="row in MODES" :key="row.key" role="none">
        <button
          type="button"
          role="menuitemradio"
          :aria-checked="mode === row.key"
          class="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-start text-[14px] font-semibold hover:bg-wash"
          :class="mode === row.key && 'bg-wash text-acc'"
          @click="choose(row.key)"
        >
          <Icon :name="row.icon" class="text-[18px]" />
          <span class="flex-1">{{ $t(`common.${row.key}_mode`) }}</span>
          <Icon v-if="mode === row.key" name="lucide:check" class="text-[16px]" />
        </button>
      </li>
    </ul>
  </div>
</template>
