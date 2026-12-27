<script setup lang="ts">
definePageMeta({ layout: "auth" });
const { t } = useI18n();
useHead({ title: () => t("reset.new_title"), meta: [{ name: "referrer", content: "no-referrer" }] });

const token = String(useRoute().query.token ?? "");
const api = useApi();
const errorText = useErrorText();
const state = ref<"checking" | "form" | "done" | "expired">("checking");
const form = reactive({ password: "", again: "" });
const errors = ref<Record<string, string>>({});
const busy = ref(false);

onMounted(async () => {
  try {
    await api.get(`/auth/reset?token=${encodeURIComponent(token)}`);
    state.value = "form";
  } catch {
    state.value = "expired";
  }
});

async function save() {
  errors.value = {};
  if (form.password.length < 8) return (errors.value = { password: t("auth.password_short") });
  if (form.password !== form.again) return (errors.value = { again: t("reset.not_same") });
  busy.value = true;
  try {
    await api.post("/auth/reset", { token, password: form.password });
    state.value = "done";
  } catch (error) {
    if (apiStatus(error) === 400 || apiStatus(error) === 410) state.value = "expired";
    else errors.value = { again: errorText(error) };
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div>
    <div v-if="state === 'checking'" class="grid place-items-center py-28 text-mut">
      <Icon name="lucide:loader-circle" class="animate-spin text-[34px]" />
    </div>
    <AuthDone v-else-if="state === 'done'" icon="check" :title="$t('reset.changed')">
      <p>{{ $t("reset.changed_text") }}</p>
      <UiButton to="/login" class="mt-6">{{ $t("auth.login") }}</UiButton>
    </AuthDone>
    <AuthDone v-else-if="state === 'expired'" icon="clock" :title="$t('reset.expired')">
      <p>{{ $t("reset.expired_text") }}</p>
      <UiButton to="/forgot-password" class="mt-6">{{ $t("reset.new_link") }}</UiButton>
      <AuthFoot :text="$t('reset.remembered')" :link="$t('auth.login')" to="/login" />
    </AuthDone>
    <template v-else>
      <AuthTitle :title="$t('reset.new_title')" :text="$t('reset.new_text')" />
      <form class="space-y-4" @submit.prevent="save">
        <UiInput
          v-model="form.password"
          type="password"
          icon="lock"
          autocomplete="new-password"
          :label="$t('reset.new_password')"
          :help="$t('auth.password_rule')"
          :error="errors.password"
        />
        <UiInput
          v-model="form.again"
          type="password"
          icon="lock"
          autocomplete="new-password"
          :label="$t('reset.again')"
          :error="errors.again"
        />
        <UiButton type="submit" block :loading="busy">{{ $t("common.save") }}</UiButton>
      </form>
    </template>
  </div>
</template>
