<template>
  <div class="relative isolate flex min-h-dvh">
    <UiPageLight />
    <main class="flex min-w-0 flex-1 flex-col items-center md:justify-center md:p-[27px] xl:px-10 xl:py-11">
      <div
        class="page-in w-full px-6 pb-10 pt-7 md:max-w-[480px] md:rounded-[28px] md:glass-card md:p-10 md:pt-9 xl:max-w-[520px]"
      >
        <NuxtLink to="/" class="inline-block" :aria-label="$t('common.home')"><UiLogo class="w-[117px]" /></NuxtLink>
        <slot />
      </div>
    </main>
    <aside
      class="sticky top-0 hidden h-dvh w-[300px] shrink-0 overflow-hidden md:block xl:w-[44.45%]"
      aria-hidden="true"
    >
      <img src="/art/auth.svg" alt="" class="size-full object-cover dark:hidden" />
      <img src="/art/auth_dark.svg" alt="" class="hidden size-full object-cover dark:block" />
    </aside>
  </div>
</template>
