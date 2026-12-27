<!-- <AppHeader /> → header of a signed-in learner; the four parts move to the tab bar on a phone -->
<script setup lang="ts">
const auth = useUserAuthStore();
const { tabs, active } = useAppTabs();
const route = useRoute();
const { y } = useWindowScroll();
// On the night picture of the Motivation page the header is white glass.
const night = computed(() => route.meta.overArt && y.value < 700);
</script>

<template>
  <header class="sticky top-2.5 z-40 px-3 md:top-3.5 md:px-6 xl:top-4">
    <div
      class="mx-auto flex h-[58px] max-w-[1440px] items-center rounded-[20px] px-4 transition-[background-color,border-color,box-shadow] duration-300 md:h-16 md:px-[18px] xl:h-[68px] xl:px-7"
      :class="
        night
          ? y > 10
            ? 'glass-bar-night text-white'
            : 'glass text-white'
          : y > 10
            ? 'glass-bar text-acc'
            : 'glass-card text-acc'
      "
    >
      <NuxtLink to="/" :aria-label="$t('common.home')">
        <UiLogo :light="night" class="w-[56px] md:w-[62px] xl:w-[66px]" />
      </NuxtLink>
      <nav class="mx-auto hidden items-center gap-1.5 md:flex xl:-translate-x-[5px]">
        <NuxtLink
          v-for="tab in tabs"
          :key="tab.key"
          :to="tab.to"
          class="flex h-10.5 items-center rounded-xl px-[17px] text-[16px] font-semibold"
          :class="
            night
              ? active === tab.key
                ? 'bg-white/15 text-white'
                : 'text-[#e6ecf2] hover:text-white'
              : active === tab.key
                ? 'bg-wash text-acc'
                : 'text-mut hover:text-acc'
          "
        >
          {{ $t(`tabs.${tab.key}`) }}
        </NuxtLink>
      </nav>
      <div class="ms-auto flex items-center md:ms-0">
        <UiThemeButton />
        <NuxtLink
          to="/notifications"
          class="relative grid size-[37px] place-items-center rounded-lg hover:opacity-75"
          :aria-label="$t('notifications.title')"
        >
          <Icon name="lucide:bell" class="text-[21px]" />
          <span
            v-if="auth.user?.unread"
            class="absolute end-1.5 top-1 size-2.5 rounded-full border-2 border-card bg-star"
          />
        </NuxtLink>
        <NuxtLink to="/account" class="ms-[7px] rounded-full" :aria-label="$t('account.title')">
          <UiAvatar :name="auth.user?.name" :size="36" :class="night && '!bg-white !text-night'" />
        </NuxtLink>
      </div>
    </div>
  </header>
</template>
