<!-- <AdminPhoneMenu v-model="open" /> → full page menu of the staff panel on a phone -->
<script setup lang="ts">
const open = defineModel<boolean>();
const { groups, active } = useAdminMenu();
const auth = useAdminAuthStore();
watch(
  () => useRoute().fullPath,
  () => (open.value = false),
);

async function logout() {
  await auth.logout();
  await navigateTo("/admin/login");
}
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 overflow-y-auto bg-[var(--menu-a)] text-white md:hidden"
    role="dialog"
    aria-modal="true"
    :aria-label="$t('admin.menu.more')"
  >
    <div class="relative min-h-full px-5 pb-10">
      <UiScene tone="menu" class="!rounded-none" />
      <header class="relative z-10 flex h-[92px] items-center justify-between">
        <button type="button" :aria-label="$t('common.close')" @click="open = false">
          <Icon name="lucide:x" class="!block text-[26px]" />
        </button>
        <UiLogo light class="w-[76px]" />
        <UiThemeButton />
      </header>
      <div class="relative flex items-center gap-3 rounded-2xl glass px-4 py-3.5">
        <UiAvatar soft :name="auth.staff?.name" :size="38" />
        <div>
          <b class="block text-[15px] font-semibold leading-5">{{ auth.staff?.name }}</b>
          <span class="block text-[12.5px] leading-5 text-[#e6ecf2]">{{ $t(`admin.role.${auth.staff?.role}`) }}</span>
        </div>
      </div>
      <template v-for="group in groups" :key="group.key">
        <h2
          v-if="group.key !== 'home'"
          class="relative mb-1.5 mt-[18px] text-[12.5px] font-semibold leading-6 text-[#b4c2d1]"
        >
          {{ $t(`admin.menu.${group.key}`) }}
        </h2>
        <div class="relative grid grid-cols-2 gap-2">
          <NuxtLink
            v-for="item in group.items"
            :key="item.key"
            :to="item.to"
            :aria-current="active === item.key ? 'page' : undefined"
            class="flex h-[52px] items-center gap-2 rounded-[14px] px-3 text-[14px] font-semibold"
            :class="active === item.key ? 'glass' : 'glass-dark'"
            @click="open = false"
          >
            <Icon :name="`lucide:${item.icon}`" class="text-[20px]" />
            <span class="flex-1">{{ $t(`admin.menu.${item.key}`) }}</span>
            <span
              v-if="item.count"
              class="grid h-[22px] min-w-6 place-items-center rounded-full bg-star px-1 text-[12.5px] leading-none text-[#1f2a36]"
            >
              {{ num(item.count) }}
            </span>
          </NuxtLink>
        </div>
      </template>
      <button
        type="button"
        class="relative mt-6 flex h-10 items-center gap-3 text-[15px] font-semibold text-[#d5dee8]"
        @click="logout"
      >
        <Icon name="lucide:log-out" class="text-[20px]" />
        {{ $t("account.logout") }}
      </button>
    </div>
  </div>
</template>
