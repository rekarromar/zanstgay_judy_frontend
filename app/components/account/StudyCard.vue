<!-- <AccountStudyCard :enrollment="enrollment" @restarted="refresh()" /> → start the program again or leave it -->
<script setup lang="ts">
const { enrollment } = defineProps<{ enrollment: { id: string; title: string; cohort: string | null } }>();
const emit = defineEmits<{ restarted: [] }>();
const { t } = useI18n();
const api = useApi();
const program = useProgramStore();
const { run, busy } = useAction();
const asking = ref<"restart" | "leave" | null>(null);
const group = computed(() => enrollment.cohort ?? enrollment.title);

async function restart() {
  if (!(await run(() => api.post(`/me/enrollments/${enrollment.id}/restart`), t("account.restarted")))) return;
  asking.value = null;
  emit("restarted");
}

async function leave() {
  if (!(await run(() => api.delete(`/me/enrollments/${enrollment.id}`), t("account.left")))) return;
  await program.load(true);
  await navigateTo(program.home);
}
</script>

<template>
  <UiCard class="flex flex-wrap items-center gap-x-5 gap-y-5">
    <div class="min-w-0 flex-1 max-md:basis-full">
      <h2 class="text-h3 font-bold">{{ $t("account.study") }}</h2>
      <p class="text-[15px] text-mut">{{ group }}</p>
    </div>
    <div class="grid grid-cols-2 gap-3 max-md:w-full">
      <UiButton size="form" variant="plain" icon="rotate-ccw" class="max-md:!px-2" @click="asking = 'restart'">
        {{ $t("account.restart") }}
      </UiButton>
      <UiButton size="form" variant="danger" icon="door-open" class="max-md:!px-2" @click="asking = 'leave'">
        {{ $t("account.leave") }}
      </UiButton>
    </div>
    <UiDialog
      :model-value="!!asking"
      :title="$t(`account.${asking ?? 'leave'}`)"
      :text="$t(`account.${asking ?? 'leave'}_text`, { group })"
      @update:model-value="asking = null"
    >
      <div class="grid grid-cols-2 gap-2">
        <UiButton size="form" variant="danger" :loading="busy" @click="asking === 'restart' ? restart() : leave()">
          {{ $t(`account.${asking ?? "leave"}`) }}
        </UiButton>
        <UiButton size="form" variant="plain" @click="asking = null">{{ $t("admin.cancel") }}</UiButton>
      </div>
    </UiDialog>
  </UiCard>
</template>
