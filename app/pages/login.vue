<script setup lang="ts">
definePageMeta({ layout: "auth" });
const { t } = useI18n();
useHead({ title: () => t("auth.login") });

const auth = useUserAuthStore();
const errorText = useErrorText();
const { link, go } = useNext();
const form = reactive({ email: "", password: "" });
const error = ref("");
const busy = ref(false);

// Someone already signed in goes on.
onMounted(() =>
  auth
    .hydrate()
    .then(() => auth.isLoggedIn && go())
    .catch(() => null),
);

async function submit() {
  busy.value = true;
  error.value = "";
  try {
    await auth.login(form.email.trim(), form.password);
    await go();
  } catch (caught) {
    error.value = errorText(caught);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div>
    <AuthTitle :title="$t('auth.login_title')" :text="$t('auth.login_text')" />
    <form class="space-y-4" @submit.prevent="submit">
      <UiInput
        v-model="form.email"
        type="email"
        icon="mail"
        ltr
        required
        autocomplete="email"
        :label="$t('auth.email')"
        placeholder="name@example.com"
      />
      <UiInput
        v-model="form.password"
        type="password"
        icon="lock"
        required
        autocomplete="current-password"
        :label="$t('auth.password')"
        :placeholder="$t('auth.password_write')"
        :error="error"
      />
      <NuxtLink to="/forgot-password" class="block text-body font-semibold text-acc hover:underline">
        {{ $t("auth.forgot") }}
      </NuxtLink>
      <UiButton type="submit" block :loading="busy">{{ $t("auth.login") }}</UiButton>
    </form>
    <AuthFoot :text="$t('auth.no_account')" :link="$t('auth.signup')" :to="link('/signup')" />
  </div>
</template>
