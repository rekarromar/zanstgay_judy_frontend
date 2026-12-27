<!-- <AppPublicFooter /> → dark footer of the public pages -->
<script setup lang="ts">
defineProps<{ motto?: string }>();
const COLUMNS = [
  {
    key: "place",
    links: [
      ["about", "/#about"],
      ["stages", "/#stages"],
      ["sciences", "/#sciences"],
    ],
  },
  {
    key: "learning",
    links: [
      ["conditions", "/#study"],
      ["study", "/#study"],
      ["faq", "/#faq"],
    ],
  },
  {
    key: "account",
    links: [
      ["login", "/login"],
      ["signup", "/signup"],
      ["verify", "/certificates/verify"],
    ],
  },
] as const;
</script>

<template>
  <footer class="relative border-white/10 md:border-t bg-deep text-on-deep">
    <div
      class="wrap flex flex-col items-center gap-6 pb-12 pt-[42px] md:items-stretch md:gap-10 md:pb-14 xl:flex-row xl:gap-0"
    >
      <div class="flex flex-col items-center md:items-start xl:w-[309px]">
        <UiLogo light class="w-[150px]" />
        <p class="mt-3 text-lead max-md:text-body md:text-body">{{ motto || $t("footer.motto") }}</p>
      </div>
      <div class="hidden flex-1 md:flex">
        <nav v-for="column in COLUMNS" :key="column.key" class="min-w-[150px] xl:first:w-[191px] xl:nth-2:w-[238px]">
          <h2 class="text-[17px] font-semibold text-white">{{ $t(`footer.${column.key}`) }}</h2>
          <NuxtLink
            v-for="[key, to] in column.links"
            :key="key"
            :to="to"
            class="mt-2 block text-[15px] hover:text-white"
          >
            {{ $t(`footer.${key}`) }}
          </NuxtLink>
        </nav>
        <p class="ms-auto flex gap-5 text-[15px]"><span>کوردی</span></p>
      </div>
      <p class="flex gap-1.5 text-[15px] font-semibold text-white md:hidden">
        <NuxtLink to="/#stages">{{ $t("nav.stages") }}</NuxtLink>
        ·
        <NuxtLink to="/#sciences">{{ $t("nav.sciences") }}</NuxtLink>
        ·
        <NuxtLink to="/#faq">{{ $t("nav.faq") }}</NuxtLink>
      </p>
      <NuxtLink to="/certificates/verify" class="text-[15px] font-semibold text-white md:hidden">
        {{ $t("footer.verify") }}
      </NuxtLink>
      <p class="text-[15px] md:hidden">کوردی</p>
    </div>
  </footer>
</template>
