<!-- <AdminMenu /> → side menu of the staff panel; a narrow rail on a tablet -->
<script setup lang="ts">
const { groups, active } = useAdminMenu();
const auth = useAdminAuthStore();
const list = ref<HTMLElement | null>(null);
// On a short screen the open page must be seen in the menu.
onMounted(() => list.value?.querySelector("[data-active=true]")?.scrollIntoView({ block: "nearest" }));

async function logout() {
  await auth.logout();
  await navigateTo("/admin/login");
}
</script>

<template>
  <aside class="sticky top-3.5 m-3.5 hidden h-[calc(100dvh-28px)] w-23 shrink-0 md:block xl:w-64">
    <UiScene tone="menu" class="!rounded-3xl" />
    <div class="relative flex h-full flex-col px-1.5 py-4 text-white xl:px-4 xl:pb-4 xl:pt-5">
      <NuxtLink to="/admin" class="mx-auto shrink-0 xl:mx-2"><UiLogo light class="w-16 xl:w-[92px]" /></NuxtLink>
      <nav
        ref="list"
        class="mt-3 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto [scrollbar-color:rgb(255_255_255/.35)_transparent] [scrollbar-width:thin] xl:mt-[13px]"
      >
        <template v-for="group in groups" :key="group.key">
          <h2
            v-if="group.key !== 'home'"
            class="px-3 pt-2.5 text-[12.5px] font-semibold leading-6 text-[#b4c2d1] max-xl:hidden xl:not-first:mt-[7px]"
          >
            {{ $t(`admin.menu.${group.key}`) }}
          </h2>
          <NuxtLink
            v-for="item in group.items"
            :key="item.key"
            :to="item.to"
            :data-active="active === item.key"
            :aria-current="active === item.key ? 'page' : undefined"
            class="relative flex shrink-0 flex-col items-center rounded-xl border py-2 text-[11.5px] font-semibold leading-5 xl:h-9 xl:flex-row xl:gap-3 xl:px-3 xl:py-0 xl:text-[15px]"
            :class="active === item.key ? 'glass text-white' : 'border-transparent text-[#d5dee8] hover:bg-white/10'"
          >
            <Icon :name="`lucide:${item.icon}`" class="text-[19px]" />
            <span class="text-center xl:flex-1 xl:text-start">{{ $t(`admin.menu.${item.key}`) }}</span>
            <span
              v-if="item.count"
              class="grid h-[22px] min-w-6 place-items-center rounded-full bg-star px-1 text-[12.5px] leading-none text-[#1f2a36] max-xl:absolute max-xl:end-3 max-xl:top-0"
            >
              {{ num(item.count) }}
            </span>
          </NuxtLink>
        </template>
      </nav>
      <div class="mt-auto shrink-0 pt-3">
        <div
          class="flex flex-col rounded-2xl glass-dark px-2 py-1 text-[11.5px] font-semibold xl:flex-row xl:justify-between xl:px-3 xl:text-[13.5px]"
        >
          <NuxtLink
            to="/"
            target="_blank"
            class="flex h-10 items-center justify-center gap-2"
            :title="$t('admin.site')"
          >
            <Icon name="lucide:external-link" class="text-[19px]" />
            <span class="max-xl:sr-only">{{ $t("admin.site") }}</span>
          </NuxtLink>
          <button
            type="button"
            class="flex h-10 items-center justify-center gap-2"
            :title="$t('account.logout')"
            @click="logout"
          >
            <Icon name="lucide:log-out" class="text-[19px]" />
            <span class="max-xl:sr-only">{{ $t("account.logout") }}</span>
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>
