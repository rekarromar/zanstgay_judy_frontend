<!-- <AdminPerson name="ئاکۆ" text="ڕاستەخۆ، ١٩ ساڵ" /> → round letter, name and one line -->
<script setup lang="ts">
defineProps<{ name: string; text?: string; ltr?: boolean }>();
</script>

<template>
  <span class="flex min-w-0 items-center gap-3">
    <UiAvatar soft :name="name" :size="38" />
    <span class="min-w-0 flex-1">
      <b class="block truncate font-semibold" :class="text ? 'text-[15px] leading-5' : 'text-[14.5px]'">{{ name }}</b>
      <span
        v-if="text"
        class="block truncate text-[12.5px] leading-5 text-mut"
        :dir="ltr ? 'ltr' : undefined"
        :class="ltr && 'text-right'"
      >
        {{ text }}
      </span>
    </span>
  </span>
</template>
