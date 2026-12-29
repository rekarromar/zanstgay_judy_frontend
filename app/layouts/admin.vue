<script setup lang="ts">
const auth = useAdminAuthStore();
const route = useRoute();
const { active } = useAdminMenu();
const menu = ref(false);
const search = ref(false);
const waiting = computed(() => auth.requests + (auth.cohort?.results ?? 0) > 0);
const TABS = [
  { key: "overview", to: "/admin", icon: "layout-grid", role: "teacher" },
  { key: "plan", to: "/admin/plan", icon: "book-open", role: "manager" },
  { key: "releases", to: "/admin/releases", icon: "calendar", role: "teacher" },
  { key: "members", to: "/admin/members", icon: "users", role: "teacher" },
] as const;
const tabs = computed(() => TABS.filter((tab) => auth.can(tab.role)));
const more = computed(() => !tabs.value.some((tab) => tab.key === active.value));
</script>

<template>
  <div class="relative isolate flex min-h-dvh">
    <UiPageLight />
    <AdminMenu />
    <div class="flex min-w-0 flex-1 flex-col">
      <header
        class="relative z-30 mx-7 mt-3.5 hidden h-[62px] items-center rounded-[18px] glass-card px-4 md:flex md:max-xl:mx-5"
      >
        <AdminGroupSwitcher class="me-3" />
        <div class="me-2 w-[min(24vw,320px)] max-lg:hidden"><AdminSearch :key="auth.program?.id" /></div>
        <button
          type="button"
          class="grid size-11 place-items-center text-acc lg:hidden"
          :aria-label="$t('admin.search')"
          @click="search = true"
        >
          <Icon name="lucide:search" />
        </button>
        <div class="ms-auto flex items-center text-acc">
          <UiThemeButton />
          <NuxtLink
            to="/admin#waiting"
            class="relative grid size-[37px] place-items-center rounded-lg hover:opacity-75"
            :aria-label="$t('admin.overview.waiting')"
          >
            <Icon name="lucide:bell" class="text-[21px]" />
            <span v-if="waiting" class="absolute end-1.5 top-1 size-2.5 rounded-full border-2 border-card bg-star" />
          </NuxtLink>
          <UiAvatar soft :name="auth.staff?.name" :size="38" class="ms-2.5" />
          <div class="ms-2 text-ink max-xl:hidden">
            <b class="block text-[14px] font-semibold leading-5">{{ auth.staff?.name }}</b>
            <span class="block text-[12.5px] leading-[17px] text-mut">{{ $t(`admin.role.${auth.staff?.role}`) }}</span>
          </div>
        </div>
      </header>
      <header class="sticky top-0 z-30 h-[78px] px-3 pt-2.5 text-white md:hidden">
        <UiScene tone="menu" class="!rounded-none" />
        <div class="relative grid h-[58px] grid-cols-[1fr_auto_1fr] items-center rounded-2xl glass px-4">
          <button type="button" class="justify-self-start" :aria-label="$t('admin.menu.more')" @click="menu = true">
            <Icon name="lucide:menu" class="!block text-[24px]" />
          </button>
          <NuxtLink to="/admin"><UiLogo light class="w-[56px]" /></NuxtLink>
          <NuxtLink to="/admin#waiting" class="relative justify-self-end" :aria-label="$t('admin.overview.waiting')">
            <Icon name="lucide:bell" class="!block text-[22px]" />
          </NuxtLink>
        </div>
      </header>
      <div class="flex items-center justify-between gap-1 px-4 pt-3 md:hidden">
        <AdminGroupSwitcher />
        <button
          type="button"
          class="ms-auto grid size-11 shrink-0 place-items-center text-acc"
          :aria-label="$t('admin.search')"
          @click="search = true"
        >
          <Icon name="lucide:search" class="!block text-[22px]" />
        </button>
      </div>
      <main
        class="page-in min-w-0 flex-1 px-4 pb-[108px] pt-5 [overflow-wrap:anywhere] md:px-7 md:pb-14 md:pt-6 xl:px-9 xl:pt-7"
      >
        <AdminNoGroup
          v-if="
            !auth.cohortId &&
            ['/admin/releases', '/admin/members', '/admin/requests', '/admin/certificates'].includes(route.path)
          "
        />
        <slot v-else />
      </main>
    </div>
    <nav class="fixed inset-x-0 bottom-0 z-40 flex h-[73px] items-center border-t border-line glass-bar px-2 md:hidden">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.key"
        :to="tab.to"
        :aria-current="active === tab.key ? 'page' : undefined"
        class="flex flex-1 flex-col items-center gap-0.5 text-[12.5px] font-semibold leading-5"
        :class="active === tab.key ? 'text-acc' : 'text-mut'"
      >
        <Icon :name="`lucide:${tab.icon}`" class="text-[22px]" />
        {{ $t(`admin.tab.${tab.key}`) }}
      </NuxtLink>
      <button
        type="button"
        class="flex flex-1 flex-col items-center gap-0.5 text-[12.5px] font-semibold leading-5"
        :class="more ? 'text-acc' : 'text-mut'"
        @click="menu = true"
      >
        <Icon name="lucide:menu" class="text-[22px]" />
        {{ $t("admin.menu.more") }}
      </button>
    </nav>
    <AdminPhoneMenu v-model="menu" />
    <UiDialog v-model="search" :title="$t('admin.find')">
      <div class="min-h-[300px]"><AdminSearch inline @done="search = false" /></div>
    </UiDialog>
  </div>
</template>
