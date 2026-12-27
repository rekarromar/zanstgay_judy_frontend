<script setup lang="ts">
definePageMeta({ layout: false });
const { t } = useI18n();
useHead({ title: () => t("admin.login.title") });
const auth = useAdminAuthStore();
const route = useRoute();
const errorText = useErrorText();
const form = reactive({ username: "", password: "" });
const error = ref("");
const busy = ref(false);

// Open the page that asked for signing in.
function go() {
  const next = String(route.query.next ?? "");
  return navigateTo(/^\/admin(\/|$|\?)/.test(next) ? next : "/admin");
}
// Someone already signed in goes on.
onMounted(async () => {
  await auth.hydrate().catch(() => null);
  if (auth.staff) await go();
});

async function submit() {
  busy.value = true;
  error.value = "";
  try {
    await auth.login(form.username.trim(), form.password);
    await go();
  } catch (caught) {
    error.value = errorText(caught);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="relative grid min-h-dvh place-items-center overflow-hidden bg-deep px-6 py-10">
    <picture class="absolute inset-0">
      <source media="(width < 768px)" srcset="/art/night_m.svg" />
      <img src="/art/night.svg" alt="" class="absolute inset-0 size-full object-cover object-bottom" />
    </picture>
    <form
      class="relative w-full max-w-[440px] rounded-[22px] glass-panel px-6 pb-7 pt-8 md:px-[37px] md:pb-9"
      @submit.prevent="submit"
    >
      <UiLogo class="mx-auto mb-3.5 !block w-[129px]" />
      <h1 class="text-[25px] font-bold leading-[1.5] md:text-[30px]">{{ $t("admin.login.title") }}</h1>
      <p class="text-[15px] leading-6 text-mut">{{ $t("admin.login.text") }}</p>
      <div class="mt-4 space-y-4">
        <UiInput
          v-model="form.username"
          small
          icon="user"
          required
          autocomplete="username"
          :label="$t('admin.login.username')"
          :placeholder="$t('admin.login.username_write')"
        />
        <UiInput
          v-model="form.password"
          small
          type="password"
          icon="lock"
          required
          autocomplete="current-password"
          :label="$t('auth.password')"
          :placeholder="$t('auth.password_write')"
          :error="error"
        />
      </div>
      <UiButton type="submit" size="form" block class="mt-4" :loading="busy">{{ $t("auth.login") }}</UiButton>
      <p class="mt-5 text-center text-[14px] leading-6 text-mut">{{ $t("admin.login.forgot") }}</p>
    </form>
  </main>
</template>
