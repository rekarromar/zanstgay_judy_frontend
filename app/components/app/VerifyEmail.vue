<!-- <AppVerifyEmail /> → reminder with a new link, for a learner whose email is not confirmed -->
<script setup lang="ts">
const { t } = useI18n();
const auth = useUserAuthStore();
const api = useApi();
const { run, busy } = useAction();
const { left, start } = useResend();

async function send() {
  if (await run(() => api.post("/auth/verify-email/resend"), t("verify.sent"))) start();
}

// The link is often opened in another tab, so look again on return.
useEventListener("focus", () => {
  if (auth.user && !auth.user.emailVerified) auth.load().catch(() => null);
});
</script>

<template>
  <div v-if="auth.user && !auth.user.emailVerified" class="wrap mt-4">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-goldbg px-4 py-3.5 md:px-5" role="status">
      <Icon name="lucide:mail-warning" class="shrink-0 text-[22px] text-gold" />
      <p class="min-w-0 flex-1 text-[15px] leading-7">
        <b class="block font-semibold">{{ $t("verify.not_confirmed") }}</b>
        {{ $t("verify.open_link") }}
        <bdi class="break-all">{{ auth.user.email }}</bdi>
      </p>
      <div class="flex flex-wrap gap-2.5 max-md:w-full">
        <UiButton size="md" variant="plain" :loading="busy" :disabled="left > 0" @click="send">
          {{ left ? $t("reset.resend_in", { time: duration(left) }) : $t("verify.send") }}
        </UiButton>
        <UiButton size="md" variant="plain" to="/account?email=change">{{ $t("account.email_change") }}</UiButton>
      </div>
    </div>
  </div>
</template>
