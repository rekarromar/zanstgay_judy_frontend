<!-- <AppPublicHeader over /> → header of the public pages; `over` sits on the night picture of the first page -->
<script setup lang="ts">
const { over } = defineProps<{ over?: boolean; play?: boolean }>();
const auth = useUserAuthStore();
const program = useProgramStore();
const { y } = useWindowScroll();
const { link } = useNext();
const open = ref(false);
const night = computed(() => over && y.value < 780);
const LINKS = [
  ["about", "#about"],
  ["stages", "#stages"],
  ["sciences", "#sciences"],
  ["study", "#study"],
  ["faq", "#faq"],
] as const;

// The public pages are drawn on the server without a session.
onMounted(async () => {
  await auth.hydrate().catch(() => null);
  if (auth.isLoggedIn) await program.load().catch(() => null);
});
</script>

<template>
  <header
    class="fixed inset-x-0 top-2.5 z-40 px-3 md:top-3.5 md:px-6 xl:top-4"
    :class="play && 'animate-[down_.8s_cubic-bezier(.2,.8,.2,1)_.2s_both]'"
  >
    <div
      class="relative mx-auto flex h-[58px] max-w-[1440px] items-center rounded-[20px] pe-3 ps-3.5 transition-[background-color,border-color,box-shadow] duration-300 md:h-16 md:px-[18px] xl:h-[68px] xl:px-7"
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
      <nav
        class="mx-auto hidden items-center gap-6 text-[15px] font-semibold md:flex xl:-translate-x-[7px] xl:gap-8"
        :class="night ? 'text-white' : 'text-mut'"
      >
        <NuxtLink
          v-for="([key, hash], i) in LINKS"
          :key="key"
          :to="`/${hash}`"
          class="hover:opacity-75"
          :class="i > 2 && 'hidden xl:block'"
        >
          {{ $t(`nav.${key}`) }}
        </NuxtLink>
      </nav>
      <div class="ms-auto flex items-center gap-1 md:ms-0 md:gap-3">
        <UiThemeButton />
        <NuxtLink
          v-if="auth.isLoggedIn"
          :to="program.home"
          class="hidden h-10.5 items-center rounded-[11px] px-[18px] text-[15px] font-semibold md:flex"
          :class="night ? 'btn-light' : 'btn-main'"
        >
          {{ $t("nav.my_study") }}
        </NuxtLink>
        <template v-else>
          <NuxtLink
            :to="link('/login')"
            class="hidden h-10.5 items-center rounded-[11px] px-[18px] text-[15px] font-semibold md:flex"
            :class="night ? 'glass-flat text-white' : 'border border-field bg-card text-acc'"
          >
            {{ $t("auth.login") }}
          </NuxtLink>
          <NuxtLink
            :to="link('/signup')"
            class="hidden h-10.5 items-center rounded-[11px] px-[18px] text-[15px] font-semibold md:flex"
            :class="night ? 'btn-light' : 'btn-main'"
          >
            {{ $t("auth.signup") }}
          </NuxtLink>
        </template>
        <button
          type="button"
          class="grid size-10 place-items-center md:hidden"
          :aria-label="$t('nav.menu')"
          :aria-expanded="open"
          @click="open = !open"
        >
          <Icon :name="open ? 'lucide:x' : 'lucide:menu'" class="text-[25px]" />
        </button>
      </div>
    </div>
    <div
      v-if="open"
      class="mt-2 animate-[pop_.2s_ease-out] rounded-[20px] glass-panel p-4 text-ink shadow-xl md:hidden"
      @click="open = false"
    >
      <NuxtLink
        v-for="[key, hash] in LINKS"
        :key="key"
        :to="`/${hash}`"
        class="block rounded-xl px-3 py-2.5 text-[16px] font-semibold hover:bg-wash"
      >
        {{ $t(`nav.${key}`) }}
      </NuxtLink>
      <div class="mt-3 grid grid-cols-2 gap-3">
        <UiButton v-if="auth.isLoggedIn" :to="program.home" class="col-span-2">{{ $t("nav.my_study") }}</UiButton>
        <template v-else>
          <UiButton :to="`/login${$route.query.next ? `?next=${$route.query.next}` : ''}`" variant="plain">
            {{ $t("auth.login") }}
          </UiButton>
          <UiButton :to="`/signup${$route.query.next ? `?next=${$route.query.next}` : ''}`">
            {{ $t("auth.signup") }}
          </UiButton>
        </template>
      </div>
    </div>
  </header>
</template>
