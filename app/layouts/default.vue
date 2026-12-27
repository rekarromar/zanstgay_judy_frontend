<template>
  <div class="relative isolate flex min-h-dvh flex-col">
    <UiPageLight />
    <AppPublicHeader />
    <main class="page-in flex flex-1 flex-col pt-[84px] md:pt-24"><slot /></main>
  </div>
</template>
