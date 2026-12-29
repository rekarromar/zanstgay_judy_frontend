<script setup lang="ts">
import type { Staff } from "~~/shared/types/admin";

type Role = "owner" | "manager" | "teacher";
definePageMeta({ layout: "admin", middleware: "admin-auth", role: "owner" });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.staff") });
const auth = useAdminAuthStore();
const api = useApi();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<Staff[]>("/admin/staff");
const ROLES: Role[] = ["owner", "manager", "teacher"];
const sorted = computed(() => [...(data.value ?? [])].sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role)));
const TONES = { owner: "dark", manager: "info", teacher: "off" } as const;
const columns = computed(() => [
  { key: "name", label: t("admin.name"), width: "31%" },
  { key: "role", label: t("admin.staff.role"), width: "17%" },
  { key: "reach", label: t("admin.staff.reach"), width: "24%" },
  { key: "seen", label: t("admin.last_seen") },
  { key: "go", width: "62px" },
]);
const dialog = reactive({ open: false, row: null as Staff | null });
const form = reactive({
  username: "",
  name: "",
  password: "",
  role: "teacher" as Role,
  programIds: [] as string[],
  cohortIds: [] as string[],
  disabled: false,
});

const initial = ref("");
const editor = useGuardedDialog(toRef(dialog, "open"), () => JSON.stringify(form) !== initial.value, busy);
function reach(row: Staff) {
  if (row.role === "owner") return t("admin.staff.everything");
  if (row.role === "teacher") return row.cohorts.map((cohort) => cohort.name).join("، ") || t("admin.staff.nothing");
  if (auth.context.programs.every((program) => row.programIds.includes(program.id))) return t("admin.staff.all_groups");
  return (
    auth.context.programs
      .filter((program) => row.programIds.includes(program.id))
      .map((program) => program.title)
      .join("، ") || t("admin.staff.nothing")
  );
}

const seen = (row: Staff) =>
  !row.lastSeenAt
    ? t("admin.never")
    : Date.now() - new Date(row.lastSeenAt).getTime() < 600_000
      ? t("admin.staff.now")
      : since(row.lastSeenAt);

function open(row: Staff | null) {
  Object.assign(form, {
    username: row?.username ?? "",
    name: row?.name ?? "",
    password: "",
    role: row?.role ?? "teacher",
    programIds: row ? [...row.programIds] : auth.context.programs.map((program) => program.id),
    cohortIds: row?.cohorts.map((cohort) => cohort.id) ?? [],
    disabled: row?.disabled ?? false,
  });
  initial.value = JSON.stringify(form);
  Object.assign(dialog, { open: true, row });
}

const flip = (list: string[], id: string, on?: boolean) => (on ? [...list, id] : list.filter((value) => value !== id));

// A teacher belongs to the programs of their groups.
async function save() {
  const programIds =
    form.role === "teacher"
      ? [...new Set(auth.context.cohorts.filter((row) => form.cohortIds.includes(row.id)).map((row) => row.programId))]
      : form.role === "manager"
        ? form.programIds
        : [];
  const body = {
    name: form.name.trim(),
    role: form.role,
    programIds,
    cohortIds: form.role === "teacher" ? form.cohortIds : [],
  };
  const row = dialog.row;
  if (
    ((row && row.disabled !== form.disabled) || (form.role === "owner" && row?.role !== "owner")) &&
    !window.confirm(
      t(form.disabled ? "manage.disable" : form.role === "owner" ? "manage.owner" : "manage.enable", {
        name: form.name,
      }),
    )
  )
    return;
  if (
    !(await run(
      () =>
        row
          ? api.patch(`/admin/staff/${row.id}`, {
              ...body,
              disabled: form.disabled,
              ...(form.password && { password: form.password }),
            })
          : api.post("/admin/staff", {
              ...body,
              username: form.username.trim().toLowerCase(),
              password: form.password,
            }),
      t("common.saved"),
    ))
  )
    return;
  dialog.open = false;
  await refresh();
}
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.staff')" :text="$t('admin.staff.text')">
      <UiButton size="md" icon="plus" @click="open(null)">{{ $t("admin.staff.new") }}</UiButton>
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[350px] rounded-2xl" />
    <div v-else class="grid items-start gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_352px]">
      <AdminCard flush>
        <AdminTable :columns="columns" :rows="sorted" opens @open="open">
          <template #name="{ row }"><AdminPerson :name="row.name" :class="row.disabled && 'opacity-50'" /></template>
          <template #role="{ row }">
            <UiChip small :tone="TONES[row.role]">{{ $t(`admin.role.${row.role}`) }}</UiChip>
          </template>
          <template #reach="{ row }">
            <span class="line-clamp-2">{{ row.disabled ? $t("admin.staff.disabled") : reach(row) }}</span>
          </template>
          <template #seen="{ row }">{{ seen(row) }}</template>
          <template #go="{ row }">
            <button
              type="button"
              class="ms-auto block text-mut"
              :aria-label="$t('admin.staff.edit', { name: row.name })"
              @click.stop="open(row)"
            >
              <Icon name="lucide:ellipsis" class="!block text-[20px]" />
            </button>
          </template>
          <template #phone="{ row }">
            <div class="flex items-center gap-2">
              <AdminPerson
                class="flex-1"
                :name="row.name"
                :text="row.disabled ? $t('admin.staff.disabled') : reach(row)"
              />
              <UiChip small :tone="TONES[row.role]">{{ $t(`admin.role.${row.role}`) }}</UiChip>
            </div>
          </template>
        </AdminTable>
      </AdminCard>
      <AdminCard :title="$t('admin.staff.roles')">
        <dl>
          <div v-for="role in ROLES" :key="role" class="border-b border-line py-3 last:border-0 last:pb-0">
            <dt class="text-[15px] font-semibold leading-7">{{ $t(`admin.role.${role}`) }}</dt>
            <dd class="text-[13.5px] leading-6 text-mut">{{ $t(`admin.staff.can.${role}`) }}</dd>
          </div>
        </dl>
      </AdminCard>
    </div>

    <UiDialog v-model="editor" :title="dialog.row?.name ?? $t('admin.staff.new')" :text="dialog.row?.username">
      <form class="space-y-4" autocomplete="off" @submit.prevent="save">
        <UiInput v-model="form.name" small required icon="user" :maxlength="100" :label="$t('admin.name')" />
        <UiInput
          v-if="!dialog.row"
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
          :required="!dialog.row"
          :label="$t(dialog.row ? 'admin.staff.new_password' : 'auth.password')"
          :help="$t('admin.staff.password_help')"
        />
        <UiField small :label="$t('admin.staff.role')">
          <AdminSegment
            v-model="form.role"
            wide
            :options="ROLES.map((value) => ({ value, label: $t(`admin.role.${value}`) }))"
          />
        </UiField>
        <AdminGroupChecks v-if="form.role === 'teacher'" v-model="form.cohortIds" />
        <fieldset v-else-if="form.role === 'manager' && auth.context.programs.length > 1" class="min-w-0">
          <legend class="mb-1 text-[14px] font-semibold">{{ $t("admin.programs.title") }}</legend>
          <label
            v-for="row in auth.context.programs"
            :key="row.id"
            class="flex min-h-11 cursor-pointer items-center gap-3 border-b border-line text-[15px] last:border-0"
          >
            <AdminCheck
              :model-value="form.programIds.includes(row.id)"
              :label="row.title"
              @update:model-value="form.programIds = flip(form.programIds, row.id, $event)"
            />
            {{ row.title }}
          </label>
        </fieldset>
        <p
          v-if="dialog.row && dialog.row.id !== auth.staff?.id"
          class="flex items-center justify-between text-[15px] font-semibold"
        >
          {{ $t("admin.staff.stop") }}
          <UiSwitch v-model="form.disabled" small :label="$t('admin.staff.stop')" />
        </p>
        <div class="grid grid-cols-2 gap-2">
          <UiButton
            type="submit"
            size="form"
            :disabled="(!!form.password || !dialog.row) && form.password.length < 10"
            :loading="busy"
          >
            {{ $t("common.save") }}
          </UiButton>
          <UiButton size="form" variant="plain" @click="editor = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
