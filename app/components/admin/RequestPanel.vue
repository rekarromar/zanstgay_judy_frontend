<!-- <AdminRequestPanel :request="row" @done="refresh()" /> → one join request with accept and reject -->
<script setup lang="ts">
import type { JoinRequest } from "~~/shared/types/admin";

const { request } = defineProps<{ request: JoinRequest }>();
const emit = defineEmits<{ done: [] }>();
const { t } = useI18n();
const api = useApi();
const auth = useAdminAuthStore();
const { run, busy } = useAction();
const rejecting = ref(false);
const forcing = ref(false);
const why = ref("full");
const text = ref("");
const override = ref("");

const facts = computed(() => [
  [t("admin.mode"), t(`mode.${request.mode}`)],
  [t("auth.gender"), request.gender ? t(`auth.${request.gender}`) : "—"],
  [t("admin.age"), request.age === null ? "—" : t("admin.years", { count: num(request.age) })],
  [t("account.country"), request.country ? t(`country.${request.country}`) : "—"],
  [t("account.city"), request.city || "—"],
  [t("account.phone"), request.phone || "—"],
  [t("admin.requests.sent"), monthDate(request.createdAt)],
]);

async function finish() {
  rejecting.value = false;
  forcing.value = false;
  await auth.refresh();
  emit("done");
}

// Someone who does not meet the rules needs a written reason.
async function accept() {
  if (request.problem && !forcing.value) return void (forcing.value = true);
  if (
    await run(
      () =>
        api.post(
          `/admin/requests/${request.id}/accept`,
          request.problem ? { overrideReason: override.value.trim() } : {},
        ),
      t("admin.requests.accepted_done"),
    )
  )
    await finish();
}

async function reject() {
  const reason = [
    why.value === "other" ? "" : t(`admin.requests.why.${why.value}`, { mode: t(`mode.${request.mode}`) }),
    text.value.trim(),
  ]
    .filter(Boolean)
    .join(". ");
  if (await run(() => api.post(`/admin/requests/${request.id}/reject`, { reason }), t("admin.requests.rejected_done")))
    await finish();
}
</script>

<template>
  <AdminCard>
    <AdminPerson :name="request.name" :text="request.email" ltr />
    <dl class="mt-3.5">
      <div
        v-for="[label, value] in facts"
        :key="label"
        class="flex justify-between border-b border-line py-[13px] leading-6 last:border-0"
      >
        <dt class="text-[14px] text-mut">{{ label }}</dt>
        <dd class="text-[15px] font-semibold">
          <bdi>{{ value }}</bdi>
        </dd>
      </div>
    </dl>
    <div v-if="request.message" class="mt-3 rounded-[10px] bg-wash px-3.5 py-3">
      <h3 class="text-[14px] font-semibold leading-6">{{ $t("admin.requests.letter") }}</h3>
      <p class="whitespace-pre-line text-[14px] leading-6">{{ request.message }}</p>
    </div>
    <p v-if="request.problem" class="mt-3 rounded-[10px] bg-goldbg px-3.5 py-3 text-[14px] leading-6">
      {{ $t(`admin.requests.problem_text.${request.problem.code}`) }}
    </p>
    <p v-if="request.reason" class="mt-3 rounded-[10px] bg-claybg px-3.5 py-3 text-[14px] leading-6">
      {{ request.reason }}
    </p>
    <div v-if="request.status === 'pending'" class="mt-4 grid grid-cols-2 gap-2">
      <UiButton size="form" icon="check" :loading="busy && !rejecting" @click="accept">
        {{ $t("admin.requests.accept") }}
      </UiButton>
      <UiButton size="form" variant="plain" @click="rejecting = true">{{ $t("admin.requests.reject") }}</UiButton>
    </div>

    <UiDialog
      v-model="rejecting"
      :title="$t('admin.requests.reject_title')"
      :text="$t('admin.requests.reject_text', { name: request.name, mode: $t(`mode.${request.mode}`) })"
    >
      <form @submit.prevent="reject">
        <div class="space-y-2.5">
          <UiChoice
            v-for="value in ['full', 'rules', 'other']"
            :key="value"
            v-model="why"
            small
            name="why"
            :value="value"
          >
            {{ $t(`admin.requests.why.${value}`, { mode: $t(`mode.${request.mode}`) }) }}
          </UiChoice>
        </div>
        <UiInput
          v-model="text"
          small
          icon="pencil"
          class="mt-4"
          :required="why === 'other'"
          :maxlength="400"
          :label="$t('admin.requests.explain')"
          :placeholder="$t('admin.requests.explain_hint')"
        />
        <div class="mt-3.5 grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" variant="danger" :loading="busy">
            {{ $t("admin.requests.reject") }}
          </UiButton>
          <UiButton size="form" variant="plain" @click="rejecting = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
    <UiDialog
      v-model="forcing"
      :title="$t('admin.requests.force_title')"
      :text="$t(`admin.requests.problem_text.${request.problem?.code ?? 'not_eligible'}`)"
    >
      <form @submit.prevent="accept">
        <UiInput
          v-model="override"
          small
          required
          icon="pencil"
          :maxlength="400"
          :label="$t('admin.requests.force_reason')"
        />
        <div class="mt-3.5 grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" :disabled="override.trim().length < 3" :loading="busy">
            {{ $t("admin.requests.accept") }}
          </UiButton>
          <UiButton size="form" variant="plain" @click="forcing = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
  </AdminCard>
</template>
