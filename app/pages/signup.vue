<script setup lang="ts">
import { apiCode, apiFetch } from "~/utils/api-fetch";

definePageMeta({ layout: "auth" });
const { t } = useI18n();
useHead({ title: () => t("auth.signup") });

const auth = useUserAuthStore();
const errorText = useErrorText();
const { link, go, keep } = useNext();
const form = reactive({ name: "", email: "", password: "", gender: "", birthDate: "" });
const errors = ref<Record<string, string>>({});
const busy = ref(false);

// Check the form before sending it.
function check() {
  const found: Record<string, string> = {};
  if (form.name.trim().length < 2) found.name = t("auth.name_needed");
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) found.email = t("auth.email_wrong");
  if (form.password.length < 8) found.password = t("auth.password_short");
  if (!form.gender) found.gender = t("auth.gender_needed");
  if (!form.birthDate || form.birthDate >= localDay()) found.birthDate = t("auth.birth_needed");
  errors.value = found;
  return !Object.keys(found).length;
}

async function submit() {
  if (!check()) return;
  busy.value = true;
  try {
    await apiFetch("/auth/register", { method: "POST", body: { ...form, email: form.email.trim() } });
    await auth.load();
    keep();
    await navigateTo("/verify-email");
  } catch (caught) {
    errors.value = { [apiCode(caught) === "email_taken" ? "email" : "form"]: errorText(caught) };
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div>
    <AuthTitle :title="$t('auth.signup')" :text="$t('auth.signup_text')" />
    <form class="space-y-4" novalidate @submit.prevent="submit">
      <UiInput
        v-model="form.name"
        icon="user"
        autocomplete="name"
        :label="$t('auth.name')"
        :placeholder="$t('auth.name_write')"
        :error="errors.name"
      />
      <UiInput
        v-model="form.email"
        type="email"
        icon="mail"
        ltr
        autocomplete="email"
        :label="$t('auth.email')"
        placeholder="name@example.com"
        :error="errors.email"
      />
      <UiInput
        v-model="form.password"
        type="password"
        icon="lock"
        autocomplete="new-password"
        :label="$t('auth.password')"
        :placeholder="$t('auth.password_rule')"
        :error="errors.password"
      />
      <UiField :label="$t('auth.gender')" :error="errors.gender">
        <div class="grid grid-cols-2 gap-3" role="radiogroup">
          <UiChoice v-model="form.gender" value="male" name="gender">{{ $t("auth.male") }}</UiChoice>
          <UiChoice v-model="form.gender" value="female" name="gender">{{ $t("auth.female") }}</UiChoice>
        </div>
      </UiField>
      <UiBirthDate
        v-model="form.birthDate"
        :label="$t('auth.birth')"
        :help="$t('auth.age_rule')"
        :error="errors.birthDate"
      />
      <p v-if="errors.form" class="text-[15px] text-clay" role="alert">{{ errors.form }}</p>
      <UiButton type="submit" block :loading="busy">{{ $t("auth.create") }}</UiButton>
    </form>
    <AuthFoot :text="$t('auth.have_account')" :link="$t('auth.login')" :to="link('/login')" />
  </div>
</template>
