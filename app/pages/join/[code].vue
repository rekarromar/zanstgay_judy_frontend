<script setup lang="ts">
import type { Invite } from "~/components/join/types";

const code = String(useRoute().params.code);
const { t } = useI18n();
const { data, error, refresh } = await useLoad<Invite>(`/join/${encodeURIComponent(code)}`);
useSeoMeta({ title: () => data.value?.cohort?.name ?? t("join.title"), robots: "noindex" });

const auth = useUserAuthStore();
const ready = ref(false);
const invited = computed(() => data.value?.cohort && !data.value.problem);

// A signed-in learner goes straight to the request; the code stays in the address.
onMounted(async () => {
  await auth.hydrate().catch(() => null);
  ready.value = true;
});
watch(
  () => ready.value && auth.isLoggedIn && data.value?.cohort?.slug,
  (slug) => slug && navigateTo({ path: `/programs/${slug}/join`, query: { code } }, { replace: true }),
);
</script>

<template>
  <div class="relative -mt-[84px] flex flex-1 items-center justify-center px-6 pb-16 pt-[110px] md:-mt-24">
    <UiScene class="!rounded-none" />
    <div
      class="relative w-full max-w-[640px] rounded-2xl glass-panel px-5 py-7 text-center md:rounded-[20px] md:px-10 md:py-12"
    >
      <UiMessage v-if="invited" icon="users" title="">
        <div class="-mt-9 w-full">
          <p class="text-body font-semibold text-acc">{{ $t("join.invited") }}</p>
          <h1 class="mt-2 text-h2 font-bold">{{ data!.cohort!.name }}</h1>
          <p class="mt-3 text-body text-mut">{{ $t("join.invited_text") }}</p>
          <UiButton :to="`/signup?next=/join/${code}`" class="mt-5">{{ $t("join.create") }}</UiButton>
          <AuthFoot :text="$t('auth.have_account')" :link="$t('auth.login')" :to="`/login?next=/join/${code}`" />
        </div>
      </UiMessage>
      <UiMessage
        v-else-if="data || apiStatus(error) === 404"
        icon="lock"
        small
        :title="$t('join.closed')"
        :text="$t('join.closed_text')"
      >
        <UiButton to="/">{{ $t("join.home") }}</UiButton>
      </UiMessage>
      <UiLoadError v-else-if="error" :error="error" @retry="refresh()" />
    </div>
  </div>
</template>
