<!-- <UiAvatar name="ئاکۆ ئەحمەد" :size="36" /> → first letter of the name on a circle -->
<script setup lang="ts">
const { size = 44 } = defineProps<{ name?: string | null; size?: number; soft?: boolean }>();
</script>

<template>
  <span
    class="grid shrink-0 place-items-center rounded-full font-semibold leading-none"
    :class="soft ? 'bg-wash text-acc' : 'bg-pri text-white'"
    :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * (size > 50 ? 0.33 : 0.39))}px` }"
    aria-hidden="true"
  >
    {{ initial(name) }}
  </span>
</template>
