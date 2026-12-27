<!-- <AppTabBar /> → the four parts at the bottom of a phone -->
<script setup lang="ts">
const { tabs, active } = useAppTabs();
</script>

<template>
  <nav class="fixed inset-x-3.5 bottom-4 z-40 flex h-[72px] items-center rounded-[22px] glass-bar px-2 md:hidden">
    <NuxtLink
      v-for="tab in tabs"
      :key="tab.key"
      :to="tab.to"
      class="flex h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-[13px] font-semibold leading-tight"
      :class="active === tab.key ? 'bg-wash text-acc' : 'text-mut'"
    >
      <Icon :name="`lucide:${tab.icon}`" class="text-[23px]" />
      {{ $t(`tabs.short.${tab.key}`) }}
    </NuxtLink>
  </nav>
</template>
