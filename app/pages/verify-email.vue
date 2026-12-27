<script setup lang="ts">
definePageMeta({ layout: "auth" });
const { t } = useI18n();
useHead({ title: () => t("verify.title") });

const route = useRoute();
const auth = useUserAuthStore();
const api = useApi();
const { go } = useNext();
const { run, busy } = useAction();
const { left, start } = useResend();
const state = ref<"wait" | "checking" | "expired" | "done">(route.query.token ? "checking" : "wait");

// The email link opens this page with a token; without one the page waits for it.
onMounted(async () => {
  if (route.query.token) {
    try {
      await api.post("/auth/verify-email", { token: String(route.query.token) });
      state.value = "done";
    } catch {
      state.value = "expired";
    }
    await auth.load().catch(() => null);
    return;
  }
  await auth.hydrate().catch(() => null);
  if (!auth.isLoggedIn) return navigateTo("/login");
  if (auth.user?.emailVerified) return go();
  start();
});

// The link may be opened in another tab.
useIntervalFn(async () => {
  if (state.value !== "wait" || document.hidden || !auth.isLoggedIn) return;
  await auth.load().catch(() => null);
  if (auth.user?.emailVerified) await go();
}, 6000);

async function resend() {
  if (await run(() => api.post("/auth/verify-email/resend"), t("verify.sent"))) {
    state.value = "wait";
    start();
  }
}
</script>

<template>
  <div>
    <div v-if="state === 'checking'" class="grid place-items-center py-28 text-mut">
      <Icon name="lucide:loader-circle" class="animate-spin text-[34px]" />
    </div>
    <AuthDone v-else-if="state === 'done'" icon="check" :title="$t('verify.done')">
      <p>{{ $t("verify.done_text") }}</p>
      <UiButton class="mt-6" @click="auth.isLoggedIn ? go() : navigateTo('/login')">
        {{ $t(auth.isLoggedIn ? "verify.go" : "auth.login") }}
      </UiButton>
    </AuthDone>
    <AuthDone v-else-if="state === 'expired'" icon="clock" :title="$t('reset.expired')">
      <p>{{ $t("verify.expired_text") }}</p>
      <UiButton
        class="mt-6"
        :loading="busy"
        @click="auth.isLoggedIn ? resend() : navigateTo('/login?next=/verify-email')"
      >
        {{ $t("reset.new_link") }}
      </UiButton>
    </AuthDone>
    <AuthDone v-else icon="mail-check" :title="$t('verify.title')">
      <p>
        {{ $t("verify.text_start") }}
        <bdi class="text-ink">{{ auth.user?.email }}</bdi>
        {{ $t("verify.text_end") }}
      </p>
      <UiButton variant="plain" class="mt-6" :loading="busy" :disabled="left > 0" @click="resend">
        {{ left ? $t("reset.resend_in", { time: duration(left) }) : $t("reset.resend") }}
      </UiButton>
      <AuthFoot :text="$t('reset.wrong_email')" :link="$t('reset.change')" to="/account?email=change" />
    </AuthDone>
  </div>
</template>
