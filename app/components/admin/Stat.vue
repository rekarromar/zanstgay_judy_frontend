<!-- <AdminStat label="ئەندامان" value="٦٤" text="٣٨ ئۆنلاین" /> → card with one number -->
<script setup lang="ts">
defineProps<{ label: string; value: string; text?: string; big?: boolean }>();
</script>

<template>
  <section
    class="rounded-2xl glass-card px-4 md:px-[25px]"
    :class="big ? 'py-4 md:pb-[17px] md:pt-[23px]' : 'py-4 md:pb-[19px] md:pt-[23px]'"
  >
    <h2 class="truncate text-[15px] leading-6 text-mut">{{ label }}</h2>
    <p
      class="truncate font-bold"
      :class="
        big
          ? 'text-[30px] leading-[45px] md:text-[34px] md:leading-[47px]'
          : 'text-[25px] leading-[38px] md:text-[28px]'
      "
    >
      {{ value }}
    </p>
    <p class="truncate text-[14px] leading-6 text-mut">{{ text }}</p>
  </section>
</template>
