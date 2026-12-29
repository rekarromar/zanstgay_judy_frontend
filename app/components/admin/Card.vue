<!-- <AdminCard title="یاساکان" text="…"> … <template #side> button </template> </AdminCard> → card with a small title; `flush` leaves the sides to its rows -->
<script setup lang="ts">
defineProps<{ title?: string; text?: string; flush?: boolean }>();
</script>

<template>
  <section
    class="min-w-0 rounded-2xl glass-card"
    :class="flush ? 'overflow-hidden' : 'px-4 pb-5 pt-5 md:px-[25px] md:pb-[25px] md:pt-6'"
  >
    <header
      v-if="title"
      class="flex flex-wrap items-center justify-between gap-3"
      :class="flush && 'px-4 pb-3 pt-3.5 md:px-[25px]'"
    >
      <div class="min-w-0">
        <h2 class="text-[18px] font-bold leading-[29px]">{{ title }}</h2>
        <p v-if="text" class="text-[14px] leading-6 text-mut">{{ text }}</p>
      </div>
      <slot name="side" />
    </header>
    <slot />
  </section>
</template>
