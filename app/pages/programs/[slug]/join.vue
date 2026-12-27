<script setup lang="ts">
import type { Invite, JoinMode } from "~/components/join/types";

definePageMeta({ layout: "app", middleware: "user-auth" });
const { t } = useI18n();
useHead({ title: () => t("join.title") });

const route = useRoute();
const slug = String(route.params.slug);
const code = typeof route.query.code === "string" ? route.query.code : "";
const api = useApi();
const program = useProgramStore();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<Invite>(
  code ? `/join/${encodeURIComponent(code)}` : `/programs/${slug}/requests`,
);
const mode = ref<string | null>(null);
const message = ref("");
const again = ref(false);

const request = computed(() => data.value?.request ?? null);
const view = computed(() => {
  if (!data.value) return "none";
  if (data.value.enrolled || request.value?.status === "accepted") return "accepted";
  if (request.value?.status === "pending") return "pending";
  if (request.value?.status === "rejected" && !again.value) return "rejected";
  return data.value.problem || !data.value.cohort ? "closed" : "form";
});
// Fitting ways first.
const modes = computed(() =>
  [...(data.value?.modes ?? [])].sort(
    (a, b) => Number(b.problem?.code !== "not_eligible") - Number(a.problem?.code !== "not_eligible"),
  ),
);
const chosen = computed(() => modes.value.find((row) => row.mode === mode.value) ?? null);
const usable = (row: JoinMode) => !row.full && row.problem?.code !== "not_eligible";
// The group takes fitting learners without a manager.
const auto = computed(() => !!data.value?.cohort?.autoAccept);
const incomplete = computed(() => chosen.value?.problem?.code === "profile_incomplete");

watch(modes, (rows) => (mode.value ??= rows.find(usable)?.mode ?? null), { immediate: true });

// One line under the name of a way of study.
function who(row: JoinMode) {
  if (row.full) return t("join.full");
  if (row.problem?.code === "not_eligible") return t("join.not_for_you");
  return t(row.gender ? `join.only_${row.gender}` : "join.everyone");
}

// Why a way of study does not fit, or where it takes place.
function where(row: JoinMode) {
  if (row.problem?.code !== "not_eligible") return t(`join.where_${row.mode}`);
  return row.problem.fields?.includes("age")
    ? t("join.ages", { min: num(row.minAge), max: num(row.maxAge) })
    : t(`join.accepts_${row.gender}`);
}

async function send() {
  const body = { mode: mode.value, message: message.value.trim() || undefined };
  if (await run(() => api.post(code ? `/join/${encodeURIComponent(code)}` : `/programs/${slug}/requests`, body))) {
    again.value = false;
    await refresh();
  }
}

async function withdraw() {
  if (await run(() => api.delete(`/me/requests/${request.value!.id}`))) await refresh();
}

// The enrollment is new, so load the program again.
async function begin() {
  await program.load(true);
  await navigateTo(`/programs/${slug}/study`);
}
</script>

<template>
  <div class="wrap flex flex-1 flex-col">
    <UiLoadError v-if="error && !data" :error="error" @retry="refresh()" />
    <div v-else-if="loading" class="space-y-5">
      <UiSkeleton class="h-14 w-72" />
      <div class="grid gap-5 xl:grid-cols-[1fr_380px]">
        <UiSkeleton class="h-80 rounded-[20px]" />
        <UiSkeleton class="h-80 rounded-[20px]" />
      </div>
    </div>

    <template v-else-if="view === 'form' && data">
      <UiPageTitle :title="$t('join.title')" :text="$t(auto ? 'join.text_auto' : 'join.text')" />
      <div
        class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px] 2xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-10"
      >
        <form class="space-y-6" @submit.prevent="send">
          <div class="grid gap-[18px] md:grid-cols-2" role="radiogroup" :aria-label="$t('join.title')">
            <label
              v-for="row in modes"
              :key="row.mode"
              class="flex min-h-[128px] gap-4 rounded-[14px] px-[22px] py-[18px]"
              :class="
                !usable(row)
                  ? 'cursor-not-allowed bg-sand ring-1 ring-field'
                  : mode === row.mode
                    ? 'cursor-pointer bg-wash ring-2 ring-pri'
                    : 'cursor-pointer bg-card ring-1 ring-field'
              "
            >
              <input
                v-model="mode"
                type="radio"
                name="mode"
                class="sr-only"
                :value="row.mode"
                :disabled="!usable(row)"
              />
              <Icon
                :name="row.mode === 'online' ? 'lucide:monitor' : 'lucide:map-pin'"
                class="mt-1 shrink-0 text-[26px]"
                :class="usable(row) ? 'text-acc' : 'text-mut'"
              />
              <span>
                <b class="block text-h4 font-bold" :class="!usable(row) && 'text-mut'">{{ $t(`mode.${row.mode}`) }}</b>
                <span class="block text-[15px] font-semibold" :class="usable(row) ? 'text-acc' : 'text-clay'">
                  {{ who(row) }}
                </span>
                <span class="block text-[15px] text-mut">{{ where(row) }}</span>
              </span>
            </label>
          </div>
          <template v-if="!incomplete">
            <UiInput
              v-if="!auto"
              v-model="message"
              icon="pencil"
              :maxlength="1000"
              :label="$t('join.message')"
              :placeholder="$t('join.message_write')"
            />
            <UiCard as="ul" class="space-y-3.5" :tone="'white'">
              <li class="flex items-center gap-3 text-body">
                <Icon name="lucide:check" class="text-[20px] text-acc" />
                {{ $t("join.age_ok") }}
              </li>
              <li class="flex items-center gap-3 text-body">
                <Icon name="lucide:check" class="text-[20px] text-acc" />
                {{ $t("join.profile_ok") }}
              </li>
            </UiCard>
          </template>
          <UiCard v-else tone="sand">
            <p class="flex items-start gap-3 text-body">
              <Icon name="lucide:circle-alert" class="mt-1 shrink-0 text-[20px] text-clay" />
              {{ $t(chosen?.problem?.fields?.includes("birthDate") ? "join.no_birth" : "join.no_gender") }}
            </p>
            <UiButton icon="user" :to="`/account?next=${encodeURIComponent(route.fullPath)}`" class="mt-4">
              {{ $t("join.complete") }}
            </UiButton>
          </UiCard>
          <UiButton
            type="submit"
            class="max-md:w-full"
            :loading="busy"
            :disabled="!chosen || incomplete"
            :variant="!chosen || incomplete ? 'plain' : 'main'"
          >
            {{ $t(auto ? "join.send_auto" : "join.send") }}
          </UiButton>
        </form>
        <JoinGroupCard :group="data.cohort!" :modes="data.modes" />
      </div>
    </template>

    <div
      v-else-if="view === 'pending'"
      class="mx-auto flex w-full max-w-[800px] flex-col items-center pt-6 text-center md:pt-[70px]"
    >
      <UiArch :width="110" :height="140" :value="0.44" class="w-[110px]" />
      <h1 class="mt-5 text-h1 font-bold">{{ $t("join.sent") }}</h1>
      <p class="mt-1 text-lead text-mut">{{ $t("join.sent_text") }}</p>
      <UiCard as="ol" class="mt-6 w-full max-w-[640px] space-y-9 text-start md:!p-9 md:!py-[46px]">
        <li
          v-for="step in [
            { icon: 'check', key: 'step_sent', tone: 'bg-pri text-white' },
            { icon: 'clock', key: 'step_check', tone: 'bg-goldbg text-gold' },
            { icon: 'book-open', key: 'step_start', tone: 'bg-sand text-mut' },
          ]"
          :key="step.key"
          class="flex items-center gap-4"
        >
          <span class="grid size-[42px] shrink-0 place-items-center rounded-full" :class="step.tone">
            <Icon :name="`lucide:${step.icon}`" class="text-[20px]" />
          </span>
          <span class="leading-7">
            <b class="block text-h4 font-bold leading-7" :class="step.key === 'step_start' && 'text-mut'">
              {{ $t(`join.${step.key}`) }}
            </b>
            <span class="text-body text-mut">
              {{ step.key === "step_sent" ? $t(`join.study_${request!.mode}`) : $t(`join.${step.key}_text`) }}
            </span>
          </span>
        </li>
      </UiCard>
      <button
        type="button"
        class="mt-7 text-body font-semibold text-acc hover:underline"
        :disabled="busy"
        @click="withdraw"
      >
        {{ $t("join.withdraw") }}
      </button>
    </div>

    <div v-else class="flex flex-1 items-center justify-center py-10">
      <div v-if="view === 'accepted'" class="flex flex-col items-center text-center">
        <UiArch :width="108" :height="134" :value="1" track="var(--pri)" color="var(--pri)" class="w-[108px]">
          <Icon name="lucide:check" class="mt-3 text-[40px] text-white" />
        </UiArch>
        <h1 class="mt-6 text-h1 font-bold">{{ $t("join.accepted") }}</h1>
        <p class="mt-2 text-lead text-mut">{{ $t("join.accepted_text", { group: data?.cohort?.name ?? "" }) }}</p>
        <UiButton class="mt-7" @click="begin">{{ $t("join.begin") }}</UiButton>
      </div>
      <UiMessage
        v-else-if="view === 'rejected'"
        icon="circle-alert"
        tone="clay"
        :title="$t('join.rejected')"
        :text="request?.reason ? $t('join.reason', { reason: request.reason }) : ''"
      >
        <UiButton @click="again = true">{{ $t("join.again") }}</UiButton>
      </UiMessage>
      <UiMessage v-else icon="lock" :title="$t('join.closed')" :text="$t('join.closed_text')">
        <UiButton to="/">{{ $t("join.home") }}</UiButton>
      </UiMessage>
    </div>
  </div>
</template>
