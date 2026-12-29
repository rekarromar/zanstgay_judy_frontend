<!-- <AdminHead title="ئەندامان" text="…" back="/admin/members" back-text="ئەندامان"> buttons </AdminHead> → title of a staff page with its buttons -->
<script setup lang="ts">
defineProps<{ title: string; text?: string; back?: string; backText?: string }>();
</script>

<template>
  <div class="mb-6 flex flex-col gap-x-6 gap-y-3.5 md:flex-row md:items-center">
    <div class="min-w-0 flex-1">
      <NuxtLink
        v-if="back"
        :to="back"
        class="flex items-center gap-1 text-[14px] font-semibold leading-[27px] text-acc hover:underline"
      >
        <Icon name="lucide:chevron-right" class="text-[18px]" />
        {{ backText }}
      </NuxtLink>
      <h1 class="text-[25px] font-bold leading-[1.5] md:text-[30px]">{{ title }}</h1>
      <p v-if="text" class="text-[15px] leading-[25px] text-mut">{{ text }}</p>
    </div>
    <div v-if="$slots.default" class="flex min-w-0 flex-wrap gap-2 md:max-w-[65%] md:justify-end"><slot /></div>
  </div>
</template>
