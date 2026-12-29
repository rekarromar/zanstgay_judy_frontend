<script setup lang="ts">
import type { Me } from "~~/shared/types/api";

definePageMeta({ layout: "app", middleware: "user-auth" });
const { t } = useI18n();
useHead({ title: () => t("account.title") });
const api = useApi();
const auth = useUserAuthStore();
const program = useProgramStore();
const { next, go } = useNext();
const { mode } = useTheme();
const LOOKS = [
  { key: "light", icon: "lucide:sun" },
  { key: "dark", icon: "lucide:moon" },
  { key: "system", icon: "lucide:monitor" },
] as const;
const { run, busy } = useAction();
const toast = useToast();
const route = useRoute();
// The address opens this window, so links from other places can too.
const changingEmail = computed({
  get: () => route.query.email === "change",
  set: (open) => navigateTo({ query: { ...route.query, email: open ? "change" : undefined } }, { replace: true }),
});
const form = reactive({ name: "", gender: "", birthDate: "", country: "", city: "", phone: "" });
const password = reactive({ open: false, current: "", next: "", error: "" });
const { data: prefs } = useLoad<{ quotePush: boolean; motivationVideoPush: boolean }>("/me/notification-preferences");
const { data: enrollments, refresh: refreshStudy } =
  useLoad<Array<{ id: string; title: string; status: string; mode: string; cohort: string | null }>>("/me/enrollments");
const enrollment = computed(() => enrollments.value?.find((row) => row.status === "active"));
const { data: motivation } = useLoad<{ quoteTime: string }>(program.enrolled ? `${program.base}/motivation` : null);

// Fill the form from the profile.
watch(
  () => auth.user,
  (user) =>
    user &&
    Object.assign(form, {
      name: user.name,
      gender: user.gender ?? "",
      birthDate: user.birthDate ?? "",
      country: user.country ?? "",
      city: user.city ?? "",
      phone: user.phone ?? "",
    }),
  { immediate: true },
);

async function save() {
  const body = {
    name: form.name,
    phone: form.phone.trim() || null,
    country: form.country || null,
    city: form.city.trim() || null,
    ...(form.gender && { gender: form.gender }),
    ...(form.birthDate && { birthDate: form.birthDate }),
  };
  if (!(await run(() => api.patch<Me>("/me", body), t("common.saved")))) return;
  await auth.load();
  if (next.value) await go();
}

// Switches save at once and go back when it fails.
async function savePrefs(key: "quotePush" | "motivationVideoPush", value: boolean) {
  if (!prefs.value) return;
  prefs.value[key] = value;
  if (
    !(await run(() =>
      api.patch("/me/notification-preferences", {
        quotePush: prefs.value!.quotePush,
        motivationVideoPush: prefs.value!.motivationVideoPush,
      }),
    ))
  )
    prefs.value[key] = !value;
}

async function savePassword() {
  password.error = password.next.length < 8 ? t("auth.password_short") : "";
  if (password.error) return;
  if (
    !(await run(
      () => api.post("/me/password", { current: password.current, password: password.next }),
      t("account.password_saved"),
    ))
  )
    return;
  Object.assign(password, { open: false, current: "", next: "" });
  await auth.load().catch((error) => toast.fail(error));
}

async function logout() {
  await auth.logout();
  await navigateTo("/");
}
</script>

<template>
  <div class="wrap">
    <h1 class="mb-5 text-h1 font-bold md:mb-8">{{ $t("account.title") }}</h1>

    <UiCard class="flex flex-wrap items-center gap-x-5 gap-y-5">
      <UiAvatar :name="auth.user?.name" :size="76" />
      <div class="min-w-0 flex-1">
        <h2 class="truncate text-h3 font-bold leading-9">{{ auth.user?.name }}</h2>
        <p class="text-[15px] text-mut">{{ enrollment?.cohort ?? $t("account.no_group") }}</p>
      </div>
      <div class="grid grid-cols-2 gap-3 max-md:w-full">
        <UiButton size="form" variant="plain" icon="lock" class="max-md:!px-2" @click="password.open = true">
          {{ $t("account.password") }}
        </UiButton>
        <UiButton size="form" variant="danger" icon="log-out" @click="logout">{{ $t("account.logout") }}</UiButton>
      </div>
    </UiCard>

    <div class="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <UiCard>
        <form class="flex h-full flex-col gap-6" @submit.prevent="save">
          <h2 class="text-h3 font-bold">{{ $t("account.info") }}</h2>
          <div class="grid items-start gap-x-5 gap-y-[22px] md:grid-cols-2">
            <UiInput v-model="form.name" icon="user" required :label="$t('auth.name')" autocomplete="name" />
            <div>
              <UiInput
                :model-value="auth.user?.email"
                disabled
                icon="mail"
                ltr
                :label="$t('auth.email')"
                class="[&_input]:!opacity-100"
              />
              <p class="mt-2 flex items-center gap-1.5 text-[15px] leading-6">
                <Icon
                  :name="auth.user?.emailVerified ? 'lucide:circle-check' : 'lucide:circle-alert'"
                  class="text-[17px]"
                  :class="auth.user?.emailVerified ? 'text-acc' : 'text-gold'"
                />
                <span class="text-mut">
                  {{ $t(auth.user?.emailVerified ? "account.email_ok" : "account.email_wait") }}
                </span>
                <button
                  type="button"
                  class="ms-auto font-semibold text-acc hover:underline"
                  @click="changingEmail = true"
                >
                  {{ $t("account.email_change") }}
                </button>
              </p>
            </div>
            <UiBirthDate v-model="form.birthDate" :label="$t('auth.birth')" />
            <UiInput
              v-if="enrollment && auth.user?.gender"
              :model-value="$t(`auth.${auth.user.gender}`)"
              disabled
              icon="user"
              :label="$t('auth.gender')"
              :help="$t('account.gender_help')"
              class="[&_input]:!opacity-100"
            />
            <UiField v-else :label="$t('auth.gender')">
              <div class="grid grid-cols-2 gap-3">
                <UiChoice v-model="form.gender" value="male" name="gender">{{ $t("auth.male") }}</UiChoice>
                <UiChoice v-model="form.gender" value="female" name="gender">{{ $t("auth.female") }}</UiChoice>
              </div>
            </UiField>
            <AccountPlaceFields v-model:country="form.country" v-model:city="form.city" />
            <UiInput
              v-model="form.phone"
              type="tel"
              icon="phone"
              ltr
              autocomplete="tel"
              :maxlength="30"
              :label="$t('account.phone')"
              placeholder="0750 000 0000"
            />
            <UiInput
              v-if="enrollment"
              :model-value="$t(`mode.${enrollment.mode}`)"
              disabled
              :icon="enrollment.mode === 'online' ? 'monitor' : 'map-pin'"
              :label="$t('account.mode')"
              :help="$t('account.mode_help')"
              class="[&_input]:!opacity-100"
            />
          </div>
          <UiButton type="submit" :loading="busy" class="mt-auto self-start max-md:self-stretch">
            {{ $t("common.save") }}
          </UiButton>
        </form>
      </UiCard>

      <UiCard>
        <h2 class="mb-3 text-h3 font-bold">{{ $t("account.look") }}</h2>
        <div class="grid grid-cols-3 gap-2.5">
          <label
            v-for="row in LOOKS"
            :key="row.key"
            class="flex h-[84px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl text-[15px] font-semibold transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-acc"
            :class="
              mode === row.key
                ? 'bg-wash text-acc ring-2 ring-pri'
                : 'bg-card text-mut ring-1 ring-field hover:text-ink'
            "
          >
            <input v-model="mode" type="radio" name="look" class="sr-only" :value="row.key" />
            <Icon :name="row.icon" class="text-[22px]" />
            {{ $t(`common.${row.key}_mode`) }}
          </label>
        </div>

        <h2 id="notifications" class="mt-7 text-h3 font-bold">{{ $t("account.push") }}</h2>
        <AccountPushSwitch />
        <div class="flex items-center justify-between gap-4 border-b border-line py-4">
          <div>
            <h3 class="text-body font-semibold leading-[27px]">{{ $t("account.quote") }}</h3>
            <p class="text-[15px] leading-[27px] text-mut">
              {{ $t("account.quote_text", { time: clockLong(motivation?.quoteTime ?? "08:00") }) }}
            </p>
          </div>
          <UiSwitch
            :model-value="prefs?.quotePush ?? false"
            :disabled="!prefs"
            :label="$t('account.quote')"
            @update:model-value="savePrefs('quotePush', !!$event)"
          />
        </div>
        <div class="flex items-center justify-between gap-4 pt-4">
          <div>
            <h3 class="text-body font-semibold leading-[27px]">{{ $t("account.video") }}</h3>
            <p class="text-[15px] leading-[27px] text-mut">{{ $t("account.video_text") }}</p>
          </div>
          <UiSwitch
            :model-value="prefs?.motivationVideoPush ?? false"
            :disabled="!prefs"
            :label="$t('account.video')"
            @update:model-value="savePrefs('motivationVideoPush', !!$event)"
          />
        </div>
      </UiCard>
    </div>

    <AttendanceMyCard class="mt-6" />
    <AccountStudyCard v-if="enrollment" class="mt-6" :enrollment="enrollment" @restarted="refreshStudy()" />

    <AccountEmailDialog v-model="changingEmail" />
    <UiDialog v-model="password.open" :title="$t('account.password')">
      <form class="space-y-4" @submit.prevent="savePassword">
        <UiInput
          v-if="auth.user?.hasPassword"
          v-model="password.current"
          type="password"
          icon="lock"
          autocomplete="current-password"
          required
          :label="$t('account.password_now')"
        />
        <NuxtLink
          v-if="auth.user?.hasPassword"
          to="/forgot-password"
          class="block text-[15px] font-semibold text-acc hover:underline"
        >
          {{ $t("auth.forgot") }}
        </NuxtLink>
        <UiInput
          v-model="password.next"
          type="password"
          icon="lock"
          autocomplete="new-password"
          required
          :label="$t('reset.new_password')"
          :help="$t('auth.password_rule')"
          :error="password.error"
        />
        <UiButton type="submit" block :loading="busy">{{ $t("common.save") }}</UiButton>
      </form>
    </UiDialog>
  </div>
</template>
