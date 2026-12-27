<!-- <AdminAcceptDialog v-model="open" :requests="picked" @done="refresh()" /> → accept many join requests at once -->
<script setup lang="ts">
import type { AcceptedMany, JoinRequest } from "~~/shared/types/admin";

const { requests } = defineProps<{ requests: JoinRequest[] }>();
const emit = defineEmits<{ done: [] }>();
const open = defineModel<boolean>();
const { t } = useI18n();
const api = useApi();
const auth = useAdminAuthStore();
const toast = useToast();
const { run, busy } = useAction();
const left = ref<Array<{ id: string; name: string; code: string }>>([]);

watch(open, (value) => value && (left.value = []));

// People who could not be accepted stay listed with the reason.
async function accept() {
  const names = new Map(requests.map((row) => [row.id, row.name]));
  const body = { ids: [...names.keys()] };
  const result = await run(() => api.post<AcceptedMany>(`/admin/cohorts/${auth.cohortId}/requests/accept`, body));
  if (!result) return;
  if (result.accepted) toast.ok(t("admin.requests.many_done", { count: num(result.accepted) }));
  left.value = result.skipped.map((row) => ({ ...row, name: names.get(row.id) ?? "" }));
  if (!left.value.length) open.value = false;
  await auth.refresh();
  emit("done");
}
</script>

<template>
  <UiDialog
    v-model="open"
    :title="$t(left.length ? 'admin.requests.many_left' : 'admin.requests.many_title')"
    :text="
      $t(left.length ? 'admin.requests.many_left_text' : 'admin.requests.many_text', {
        count: num(left.length || requests.length),
      })
    "
  >
    <template v-if="left.length">
      <ul class="max-h-[300px] overflow-y-auto">
        <li v-for="row in left" :key="row.id" class="flex items-center gap-3 border-b border-line py-3 last:border-0">
          <b class="min-w-0 flex-1 truncate text-[15px] font-semibold">{{ row.name }}</b>
          <UiChip small tone="clay">{{ $t(`admin.requests.problem.${row.code}`) }}</UiChip>
        </li>
      </ul>
      <UiButton size="form" block class="mt-3.5" @click="open = false">{{ $t("admin.done") }}</UiButton>
    </template>
    <div v-else class="grid grid-cols-2 gap-2">
      <UiButton size="form" icon="check" :loading="busy" @click="accept">{{ $t("admin.requests.accept") }}</UiButton>
      <UiButton size="form" variant="plain" :disabled="busy" @click="open = false">{{ $t("admin.cancel") }}</UiButton>
    </div>
  </UiDialog>
</template>
