<script setup lang="ts">
const program = useProgramStore();
await program.load().catch(() => null);
</script>

<template>
  <div class="relative isolate flex min-h-dvh flex-col pt-2.5 md:pt-3.5 xl:pt-4">
    <UiPageLight />
    <AppHeader />
    <AppVerifyEmail v-if="!$route.meta.overArt" />
    <AppPushCard />
    <main
      class="page-in flex flex-1 flex-col"
      :class="$route.meta.overArt ? 'pb-[120px] md:pb-16' : 'pb-[120px] pt-[22px] md:pb-16 md:pt-9 xl:pb-22'"
    >
      <slot />
    </main>
    <AppTabBar />
  </div>
</template>
