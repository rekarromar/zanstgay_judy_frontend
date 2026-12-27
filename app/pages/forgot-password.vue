<script setup lang="ts">
definePageMeta({ layout: "auth" });
const { t } = useI18n();
useHead({ title: () => t("reset.title") });

const api = useApi();
const { run, busy } = useAction();
const { left, start } = useResend();
const email = ref(useUserAuthStore().user?.email ?? "");
const sent = ref(false);

async function send() {
  if (!(await run(() => api.post("/auth/forgot", { email: email.value.trim() })))) return;
  sent.value = true;
  start();
}
</script>

<template>
  <AuthDone v-if="sent" icon="mail-check" :title="$t('reset.check')">
    <p>
      {{ $t("reset.check_start") }}
      <bdi class="text-ink">{{ email }}</bdi>
      {{ $t("reset.check_end") }}
    </p>
    <UiButton variant="plain" class="mt-6" :loading="busy" :disabled="left > 0" @click="send">
      {{ left ? $t("reset.resend_in", { time: duration(left) }) : $t("reset.resend") }}
    </UiButton>
    <AuthFoot :text="$t('reset.wrong_email')" :link="$t('reset.change')" @go="sent = false" />
  </AuthDone>
  <div v-else>
    <AuthTitle :title="$t('auth.forgot')" :text="$t('reset.text')" />
    <form class="space-y-4" @submit.prevent="send">
      <UiInput
        v-model="email"
        type="email"
        icon="mail"
        ltr
        required
        autocomplete="email"
        :label="$t('auth.email')"
        placeholder="name@example.com"
      />
      <UiButton type="submit" block :loading="busy">{{ $t("reset.send") }}</UiButton>
    </form>
    <AuthFoot :text="$t('reset.remembered')" :link="$t('auth.login')" to="/login" />
  </div>
</template>
