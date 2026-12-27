<!-- <AccountEmailDialog v-model="open" /> → asks for a new email; it changes when the link sent to it is opened -->
<script setup lang="ts">
const open = defineModel<boolean>({ required: true });
const { t } = useI18n();
const api = useApi();
const errorText = useErrorText();
const form = reactive({ email: "", password: "" });
const errors = ref<{ email?: string; password?: string }>({});
const sentTo = ref("");
const busy = ref(false);

watch(open, () => {
  Object.assign(form, { email: "", password: "" });
  errors.value = {};
  sentTo.value = "";
});

async function send() {
  busy.value = true;
  errors.value = {};
  try {
    await api.post("/me/email", { email: form.email.trim(), password: form.password });
    sentTo.value = form.email.trim();
  } catch (error) {
    const field = apiCode(error) === "wrong_password" ? "password" : "email";
    errors.value = { [field]: errorText(error) };
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <UiDialog v-model="open" :title="t('account.email_change')">
    <div v-if="sentTo">
      <p class="text-body leading-8">
        {{ $t("verify.text_start") }}
        <bdi class="break-all font-semibold">{{ sentTo }}</bdi>
        {{ $t("account.email_sent") }}
      </p>
      <UiButton block class="mt-6" @click="open = false">{{ $t("common.close") }}</UiButton>
    </div>
    <form v-else class="space-y-4" @submit.prevent="send">
      <UiInput
        v-model="form.email"
        type="email"
        icon="mail"
        ltr
        required
        autocomplete="email"
        placeholder="name@example.com"
        :label="$t('account.email_new')"
        :help="$t('account.email_help')"
        :error="errors.email"
      />
      <UiInput
        v-model="form.password"
        type="password"
        icon="lock"
        required
        autocomplete="current-password"
        :label="$t('account.password_now')"
        :error="errors.password"
      />
      <NuxtLink to="/forgot-password" class="block text-[15px] font-semibold text-acc hover:underline">
        {{ $t("auth.forgot") }}
      </NuxtLink>
      <UiButton type="submit" block :loading="busy">{{ $t("verify.send") }}</UiButton>
    </form>
  </UiDialog>
</template>
