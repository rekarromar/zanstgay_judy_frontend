<script setup lang="ts">
type Mode = "in_person" | "online";
interface Rule {
  mode: Mode;
  capacity: number | null;
  gender: "male" | "female" | null;
  minAge: number | null;
  maxAge: number | null;
  taken?: number;
}
interface Group {
  id: string;
  name: string;
  programId: string;
  nodeId: string | null;
  status: "planned" | "running" | "finished";
  startsAt: string | null;
  endsAt: string | null;
  inviteOpen: boolean;
  autoAccept: boolean;
  inviteOpensAt: string | null;
  inviteExpiresAt: string | null;
  invite: string;
  sequential: boolean | null;
  chatUrl: string | null;
  archiveAccess: "full" | "completed" | "none";
  modes: Rule[];
}

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
const auth = useAdminAuthStore();
const api = useApi();
const toast = useToast();
const { run, busy } = useAction();
const id = useRoute().params.id as string;
const isNew = id === "new";
const { data, error, loading, refresh } = useLoad<Group>(isNew ? null : `/admin/cohorts/${id}`);
useHead({ title: () => data.value?.name ?? t("admin.groups.new") });

const MODES: Mode[] = ["in_person", "online"];
const ICONS = { in_person: "map-pin", online: "monitor" };
const form = reactive({
  name: "",
  programId: auth.program?.id ?? "",
  nodeId: "",
  startsAt: "",
  endsAt: "",
  status: "planned" as Group["status"],
  inviteOpen: true,
  accept: "manual",
  inviteOpensAt: "",
  inviteExpiresAt: "",
  sequential: "",
  chatUrl: "",
  archiveAccess: "completed" as Group["archiveAccess"],
});
const rules = reactive<Record<Mode, Rule & { on: boolean }>>({
  in_person: { mode: "in_person", on: true, capacity: 30, gender: "male", minAge: 15, maxAge: 35 },
  online: { mode: "online", on: true, capacity: 60, gender: null, minAge: 15, maxAge: 35 },
});
const who = ref<Mode | null>(null);
const snapshot = () => JSON.stringify([form, rules]);
const initial = ref(snapshot());
const dirty = computed(() => initial.value !== snapshot());
useUnsaved(dirty);
const dateProblem = computed(
  () =>
    !!(
      (form.startsAt && form.endsAt && form.endsAt < form.startsAt) ||
      (form.inviteOpensAt && form.inviteExpiresAt && form.inviteExpiresAt < form.inviteOpensAt)
    ),
);
const hasMode = computed(() => MODES.some((mode) => rules[mode].on));
watch(
  () => form.programId,
  () => {
    if (isNew) form.nodeId = "";
  },
);
const { data: plan } = useLoad<{ nodes: Array<{ id: string; name: string; depth: number; order: number }> }>(() =>
  form.programId ? `/admin/programs/${form.programId}/nodes` : null,
);
// A group takes the whole program, unless one stage is chosen.
const stages = computed(() => [
  { value: "", label: t("admin.groups.all_stages") },
  ...(plan.value?.nodes ?? [])
    .filter((row) => row.depth === 1)
    .sort((a, b) => a.order - b.order)
    .map((row) => ({ value: row.id, label: row.name })),
]);

watch(
  data,
  (row) => {
    if (!row) return;
    const day = (value: string | null) => fromMoment(value).day;
    Object.assign(form, {
      ...row,
      nodeId: row.nodeId ?? "",
      accept: row.autoAccept ? "auto" : "manual",
      startsAt: day(row.startsAt),
      endsAt: day(row.endsAt),
      inviteOpensAt: day(row.inviteOpensAt),
      inviteExpiresAt: day(row.inviteExpiresAt),
      sequential: row.sequential === null ? "" : String(row.sequential),
      chatUrl: row.chatUrl ?? "",
    });
    for (const mode of MODES)
      Object.assign(rules[mode], row.modes.find((rule) => rule.mode === mode) ?? {}, {
        on: row.modes.some((rule) => rule.mode === mode),
      });
    initial.value = snapshot();
  },
  { immediate: true },
);

const genderText = (rule: Rule) => (rule.gender ? t(`auth.${rule.gender}`) : t("admin.groups.both"));
const ageText = (rule: Rule) =>
  rule.minAge && rule.maxAge
    ? t("admin.groups.ages", { from: num(rule.minAge), to: num(rule.maxAge) })
    : rule.minAge
      ? t("admin.groups.age_from", { from: num(rule.minAge) })
      : rule.maxAge
        ? t("admin.groups.age_to", { to: num(rule.maxAge) })
        : t("admin.groups.any_age");

async function save() {
  if (!form.name.trim() || !hasMode.value || dateProblem.value) return;
  if (
    form.status === "finished" &&
    data.value?.status !== "finished" &&
    !window.confirm(t("manage.finishGroup", { name: form.name }))
  )
    return;
  const at = (day: string, time = "00:00") => (day ? toMoment(day, time) : null);
  const { programId, sequential, chatUrl, nodeId, ...rest } = form;
  const body = {
    ...(isNew && { programId }),
    name: rest.name.trim(),
    status: rest.status,
    inviteOpen: rest.inviteOpen,
    autoAccept: rest.accept === "auto",
    archiveAccess: rest.archiveAccess,
    nodeId: nodeId || null,
    sequential: sequential === "" ? null : sequential === "true",
    chatUrl: chatUrl.trim() || null,
    startsAt: at(form.startsAt),
    endsAt: at(form.endsAt, "23:59"),
    inviteOpensAt: at(form.inviteOpensAt),
    inviteExpiresAt: at(form.inviteExpiresAt, "23:59"),
    modes: MODES.filter((mode) => rules[mode].on).map((mode) => ({
      mode,
      capacity: rules[mode].capacity,
      gender: rules[mode].gender,
      minAge: rules[mode].minAge,
      maxAge: rules[mode].maxAge,
    })),
  };
  const done = await run(
    () =>
      isNew
        ? api.post<{ id: string }>("/admin/cohorts", body)
        : api.patch<{ id: string }>(`/admin/cohorts/${id}`, body),
    t(isNew ? "admin.groups.created" : "common.saved"),
  );
  if (!done) return;
  initial.value = snapshot();
  await auth.refresh();
  auth.choose(done.id);
  if (isNew) await navigateTo("/admin/groups");
  else await refresh();
}

// A new code stops the old link.
async function renew() {
  if (dirty.value || !window.confirm(t("manage.renew", { name: form.name }))) return;
  if (await run(() => api.post(`/admin/cohorts/${id}/invite`, { renew: true }), t("admin.groups.renewed")))
    await refresh();
}

async function copy() {
  await navigator.clipboard.writeText(data.value!.invite).then(
    () => toast.ok(t("common.copied")),
    (caught) => toast.fail(caught),
  );
}
</script>

<template>
  <div>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[640px] rounded-2xl" />
    <form v-else @submit.prevent="save">
      <p v-if="dateProblem || !hasMode" class="mb-4 rounded-xl bg-claybg p-3 text-[15px] text-clay" role="alert">
        {{ t(dateProblem ? "manage.dates" : "manage.mode") }}
      </p>
      <AdminHead
        :title="data?.name ?? $t('admin.groups.new')"
        :text="$t('admin.groups.form_text')"
        back="/admin/groups"
        :back-text="$t('admin.menu.groups')"
      >
        <UiButton size="md" variant="plain" to="/admin/groups">{{ $t("admin.cancel") }}</UiButton>
        <UiButton
          type="submit"
          size="md"
          icon="check"
          :disabled="!form.name.trim() || !hasMode || dateProblem"
          :loading="busy"
        >
          {{ $t(isNew ? "admin.create" : "common.save") }}
        </UiButton>
      </AdminHead>
      <div class="grid items-start gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_352px]">
        <div class="space-y-4 md:space-y-6">
          <AdminCard :title="$t('admin.groups.info')">
            <div class="mt-2 grid gap-4 md:grid-cols-2">
              <UiInput
                v-model="form.name"
                small
                required
                icon="layers"
                class="md:col-span-2"
                :maxlength="120"
                :label="$t('admin.groups.name')"
              />
              <UiSelect
                v-if="isNew && auth.context.programs.length > 1"
                v-model="form.programId"
                small
                icon="book-open"
                class="md:col-span-2"
                :label="$t('admin.programs.one')"
                :options="
                  auth.context.programs
                    .filter(
                      (row) =>
                        auth.can('owner') ||
                        auth.staff?.programs.some((grant) => grant.programId === row.id && grant.role === 'manager'),
                    )
                    .map((row) => ({ value: row.id, label: row.title }))
                "
              />
              <UiDate v-model="form.startsAt" small long :label="$t('admin.groups.start')" />
              <UiSelect
                v-model="form.nodeId"
                small
                icon="book-open"
                :label="$t('admin.groups.stage')"
                :options="stages"
              />
              <template v-if="!isNew">
                <UiDate v-model="form.endsAt" small long :min="form.startsAt" :label="$t('admin.groups.end')" />
                <UiSelect
                  v-model="form.status"
                  small
                  icon="flag"
                  :label="$t('admin.state')"
                  :options="
                    (['planned', 'running', 'finished'] as const).map((value) => ({
                      value,
                      label: $t(`admin.groups.state.${value}`),
                    }))
                  "
                />
              </template>
            </div>
          </AdminCard>
          <div class="grid gap-4 md:grid-cols-2">
            <AdminCard v-for="mode in MODES" :key="mode">
              <header class="flex items-center gap-3">
                <Icon :name="`lucide:${ICONS[mode]}`" class="text-[21px] text-acc" />
                <h2 class="flex-1 text-[18px] font-bold leading-[29px]">{{ $t(`mode.${mode}`) }}</h2>
                <UiSwitch v-model="rules[mode].on" small :disabled="!!rules[mode].taken" :label="$t(`mode.${mode}`)" />
              </header>
              <div :class="!rules[mode].on && 'pointer-events-none opacity-50'" :inert="!rules[mode].on">
                <UiInput
                  v-model="rules[mode].capacity"
                  small
                  type="number"
                  icon="users"
                  class="mt-3"
                  :max="100000"
                  :label="$t('admin.groups.places')"
                  :placeholder="$t('admin.groups.no_limit')"
                />
                <p class="mt-4 text-[14px] font-semibold leading-6">{{ $t("admin.groups.who") }}</p>
                <button
                  type="button"
                  class="mt-1.5 flex flex-wrap gap-2 rounded-lg hover:brightness-95"
                  :aria-label="$t('admin.groups.who')"
                  @click="who = mode"
                >
                  <UiChip small>{{ genderText(rules[mode]) }}</UiChip>
                  <UiChip small>{{ ageText(rules[mode]) }}</UiChip>
                </button>
              </div>
            </AdminCard>
          </div>
        </div>
        <div class="space-y-4 md:space-y-6">
          <AdminCard :title="$t('admin.groups.enrol')">
            <template v-if="!isNew" #side>
              <UiSwitch v-model="form.inviteOpen" small :label="$t('admin.groups.enrol')" />
            </template>
            <div class="mt-2 space-y-4">
              <UiDate v-model="form.inviteOpensAt" small long :label="$t('admin.groups.opens')" />
              <UiDate
                v-model="form.inviteExpiresAt"
                small
                long
                :min="form.inviteOpensAt"
                :label="$t('admin.groups.closes')"
              />
            </div>
            <p
              v-if="isNew"
              class="mt-4 flex items-center gap-3 rounded-[10px] bg-wash px-3.5 py-3 text-[14px] leading-6"
            >
              <Icon name="lucide:link" class="shrink-0 text-[19px] text-acc" />
              {{ $t("admin.groups.link_later") }}
            </p>
            <template v-else-if="data">
              <p
                class="mt-4 truncate rounded-[10px] bg-wash px-3.5 py-3 text-right text-[14px] font-semibold leading-6"
                dir="ltr"
              >
                {{ data.invite.replace(/^https?:\/\//, "") }}
              </p>
              <div class="mt-2 flex gap-2">
                <UiButton size="sm" variant="plain" icon="copy" @click="copy">{{ $t("admin.copy") }}</UiButton>
                <UiButton
                  size="sm"
                  variant="plain"
                  icon="refresh-cw"
                  :disabled="busy || dirty"
                  :title="dirty ? t('desk.switch') : undefined"
                  @click="renew"
                >
                  {{ $t("admin.groups.renew") }}
                </UiButton>
              </div>
            </template>
          </AdminCard>
          <AdminCard :title="$t('admin.groups.accept')">
            <div class="mt-3 space-y-2">
              <UiChoice
                v-for="value in ['manual', 'auto']"
                :key="value"
                v-model="form.accept"
                small
                name="accept"
                :value="value"
              >
                {{ $t(`admin.groups.accept_${value}`) }}
                <span class="block text-[13px] font-normal leading-5 text-mut">
                  {{ $t(`admin.groups.accept_${value}_text`) }}
                </span>
              </UiChoice>
            </div>
          </AdminCard>
          <AdminCard :title="$t('admin.groups.after')">
            <div class="mt-3 space-y-2">
              <UiChoice
                v-for="value in ['completed', 'full', 'none'] as const"
                :key="value"
                v-model="form.archiveAccess"
                small
                name="after"
                :value="value"
              >
                {{ $t(`admin.groups.after_${value}`) }}
              </UiChoice>
            </div>
          </AdminCard>
          <AdminCard>
            <details class="group">
              <summary class="flex list-none items-center justify-between text-[18px] font-bold leading-[29px]">
                {{ $t("admin.menu.more") }}
                <Icon name="lucide:chevron-down" class="text-[18px] text-mut group-open:rotate-180" />
              </summary>
              <div class="mt-3 space-y-4">
                <UiInput
                  v-model="form.chatUrl"
                  small
                  ltr
                  type="url"
                  icon="link"
                  :label="$t('admin.groups.chat')"
                  placeholder="https://"
                />
                <UiSelect
                  v-model="form.sequential"
                  small
                  icon="list"
                  :label="$t('admin.groups.order')"
                  :options="[
                    { value: '', label: $t('admin.groups.order_program') },
                    { value: 'true', label: $t('admin.groups.order_yes') },
                    { value: 'false', label: $t('admin.groups.order_no') },
                  ]"
                />
              </div>
            </details>
          </AdminCard>
        </div>
      </div>
    </form>
    <UiDialog
      :model-value="!!who"
      :title="$t('admin.groups.who')"
      :text="who ? $t(`mode.${who}`) : ''"
      @update:model-value="who = null"
    >
      <div v-if="who" class="space-y-4">
        <UiSelect
          small
          icon="users"
          :model-value="rules[who].gender ?? ''"
          :label="$t('auth.gender')"
          :options="[
            { value: '', label: $t('admin.groups.both') },
            { value: 'male', label: $t('auth.male') },
            { value: 'female', label: $t('auth.female') },
          ]"
          @update:model-value="rules[who].gender = ($event || null) as Rule['gender']"
        />
        <div class="grid grid-cols-2 gap-3">
          <UiInput v-model="rules[who].minAge" small type="number" :max="120" :label="$t('admin.groups.min_age')" />
          <UiInput v-model="rules[who].maxAge" small type="number" :max="120" :label="$t('admin.groups.max_age')" />
        </div>
        <UiButton size="form" block @click="who = null">{{ $t("admin.done") }}</UiButton>
      </div>
    </UiDialog>
  </div>
</template>
