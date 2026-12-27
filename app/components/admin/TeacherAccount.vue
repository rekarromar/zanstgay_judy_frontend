<!-- <AdminTeacherAccount :teacher="teacher" :teachers="all" @done="refresh()" /> → login account and groups of a teacher; owners only -->
<script setup lang="ts">
import type { Staff, Teacher } from "~~/shared/types/admin";

const { teacher, teachers } = defineProps<{ teacher: Teacher; teachers: Teacher[] }>();
const emit = defineEmits<{ done: [] }>();
const { t } = useI18n();
const auth = useAdminAuthStore();
const api = useApi();
const { run, busy } = useAction();
const { data, refresh } = useLoad<Staff[]>("/admin/staff");
const account = computed(() => data.value?.find((row) => row.id === teacher.staffId));
// Accounts no other teacher uses.
const free = computed(() => (data.value ?? []).filter((row) => !teachers.some((one) => one.staffId === row.id)));
const kind = ref<"new" | "ready">("new");
const form = reactive({ staffId: "", username: "", password: "", cohortIds: [] as string[], disabled: false });
watch(
  account,
  (row) =>
    Object.assign(form, {
      staffId: "",
      username: "",
      password: "",
      cohortIds: row?.cohorts.map((cohort) => cohort.id) ?? [],
      disabled: row?.disabled ?? false,
    }),
  { immediate: true },
);

// A teacher belongs to the programs of their groups; without a group, to the current one.
function programsOf(cohortIds: string[]) {
  const ids = auth.context.cohorts.filter((row) => cohortIds.includes(row.id)).map((row) => row.programId);
  return ids.length ? [...new Set(ids)] : (account.value?.programIds ?? [auth.program!.id]);
}

const link = (staffId: string | null) => api.patch(`/admin/teachers/${teacher.id}`, { staffId });

async function save() {
  const { cohortIds, password } = form;
  const reach = { role: "teacher", cohortIds, programIds: programsOf(cohortIds) };
  const saved = await run(async () => {
    if (account.value) {
      const body = { ...reach, disabled: form.disabled, ...(password && { password }) };
      await api.patch(`/admin/staff/${account.value.id}`, body);
    } else if (kind.value === "ready") {
      await link(form.staffId);
    } else {
      const username = form.username.trim().toLowerCase();
      const made = await api.post<{ id: string }>("/admin/staff", { ...reach, name: teacher.name, username, password });
      await link(made.id);
    }
    return true;
  }, t("common.saved"));
  await refresh();
  if (saved) emit("done");
}

async function unlink() {
  if (await run(() => link(null), t("common.saved"))) emit("done");
}

const ready = computed(() => {
  if (!account.value && kind.value === "ready") return !!form.staffId;
  return account.value && !form.password ? true : form.password.length >= 10;
});
</script>

<template>
  <AdminCard :title="$t('admin.teachers.login')" :text="$t('admin.teachers.login_text')">
    <UiSkeleton v-if="!data" class="mt-4 h-[180px] rounded-xl" />
    <!-- A manager or an owner is changed on the staff page. -->
    <div v-else-if="account && account.role !== 'teacher'" class="mt-4 text-[15px]">
      <p dir="ltr" class="text-end font-semibold">{{ account.username }}</p>
      <p class="mt-1 text-mut">{{ $t("admin.teachers.other_role", { role: $t(`admin.role.${account.role}`) }) }}</p>
      <div class="mt-4 flex gap-2">
        <UiButton size="sm" variant="plain" to="/admin/staff">{{ $t("admin.menu.staff") }}</UiButton>
        <UiButton size="sm" variant="plain" :disabled="busy" @click="unlink">
          {{ $t("admin.teachers.unlink") }}
        </UiButton>
      </div>
    </div>
    <form v-else class="mt-4 space-y-4" autocomplete="off" @submit.prevent="save">
      <p v-if="account" class="flex items-center gap-2 rounded-[10px] bg-wash px-3.5 py-3 text-[15px] font-semibold">
        <Icon name="lucide:at-sign" class="text-[18px] text-acc" />
        <span dir="ltr">{{ account.username }}</span>
      </p>
      <AdminSegment
        v-else-if="free.length"
        v-model="kind"
        wide
        :options="[
          { value: 'new', label: $t('admin.teachers.new_login') },
          { value: 'ready', label: $t('admin.teachers.ready_login') },
        ]"
      />
      <UiSelect
        v-if="!account && kind === 'ready'"
        v-model="form.staffId"
        small
        icon="user"
        :label="$t('admin.menu.staff')"
        :options="[
          { value: '', label: $t('admin.choose') },
          ...free.map((row) => ({ value: row.id, label: `${row.name} (${row.username})` })),
        ]"
      />
      <template v-else>
        <UiInput
          v-if="!account"
          v-model="form.username"
          small
          ltr
          required
          icon="at-sign"
          autocomplete="off"
          :maxlength="60"
          :label="$t('admin.login.username')"
          :help="$t('admin.staff.username_help')"
        />
        <UiInput
          v-model="form.password"
          small
          type="password"
          icon="lock"
          autocomplete="new-password"
          :required="!account"
          :label="$t(account ? 'admin.staff.new_password' : 'auth.password')"
          :help="$t('admin.staff.password_help')"
        />
        <AdminGroupChecks v-model="form.cohortIds" />
        <p v-if="account" class="flex items-center justify-between text-[15px] font-semibold">
          {{ $t("admin.staff.stop") }}
          <UiSwitch v-model="form.disabled" small :label="$t('admin.staff.stop')" />
        </p>
      </template>
      <div class="flex gap-2">
        <UiButton type="submit" size="md" :disabled="!ready" :loading="busy">{{ $t("common.save") }}</UiButton>
        <UiButton v-if="account" size="md" variant="plain" class="ms-auto" :disabled="busy" @click="unlink">
          {{ $t("admin.teachers.unlink") }}
        </UiButton>
      </div>
    </form>
  </AdminCard>
</template>
