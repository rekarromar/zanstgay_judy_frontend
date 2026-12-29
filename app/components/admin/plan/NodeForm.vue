<!-- <AdminPlanNodeForm :node="node" :program-id="id" @done="refresh()" /> → name and rules of a stage or a term -->
<script setup lang="ts">
import type { PlanNode } from "~~/shared/types/admin";

// `childLevel` is the name of what goes inside: "وەرز" in a stage; empty when subjects go here.
const { node, programId, childLevel } = defineProps<{ node: PlanNode; programId: string; childLevel: string }>();
const emit = defineEmits<{ done: [chosen?: string] }>();
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const { data: templates } = useLoad<Array<{ id: string; name: string }>>("/admin/certificate-templates");
const removing = ref(false);
const read = () => ({
  name: node.name,
  description: node.description ?? "",
  months: node.months,
  isRequired: node.isRequired,
  requireChildren: node.requireChildren,
  minOptional: node.minOptional,
  certificateTemplateId: node.certificateTemplateId ?? "",
  open: node.status === "open",
});
const form = reactive(read());
const dirty = computed(() => JSON.stringify(form) !== JSON.stringify(read()));
const deleted = ref(false);
useUnsaved(() => !deleted.value && dirty.value);
watch(
  () => node,
  () => Object.assign(form, read()),
);
const path = computed(() => `/admin/programs/${programId}/nodes/${node.id}`);

async function save() {
  const { open, ...rest } = form;
  if (
    await run(
      () =>
        api.patch(path.value, {
          ...rest,
          name: form.name.trim(),
          certificateTemplateId: form.certificateTemplateId || null,
          status: open ? "open" : "hidden",
        }),
      t("common.saved"),
    )
  )
    emit("done");
}

async function duplicate() {
  if (!window.confirm(t("manage.duplicate", { name: node.name }))) return;
  if (await run(() => api.post(`${path.value}/duplicate`), t("admin.plan.duplicated"))) emit("done");
}

async function remove() {
  if (!(await run(() => api.delete(path.value), t("admin.deleted")))) return;
  deleted.value = true;
  removing.value = false;
  emit("done", node.parentId ?? "");
}

// The final exam of a stage is written on its own page.
async function openFinal() {
  if (node.finalId) return navigateTo(`/admin/exams/${node.finalId}`);
  const made = await run(() =>
    api.post<{ id: string }>("/admin/exams", {
      kind: "node_final",
      nodeId: node.id,
      title: t("admin.plan.final_of", { name: node.name }),
    }),
  );
  if (made) await navigateTo(`/admin/exams/${made.id}`);
}
</script>

<template>
  <AdminCard :title="$t('admin.plan.node_info')">
    <form class="mt-3" @submit.prevent="save">
      <div class="grid gap-4 md:grid-cols-2">
        <UiInput v-model="form.name" small required icon="layers" :maxlength="200" :label="$t('admin.name')" />
        <UiInput
          v-model="form.months"
          small
          type="number"
          icon="calendar"
          :max="120"
          :label="$t('admin.plan.months')"
        />
        <UiInput
          v-model="form.description"
          small
          icon="file-text"
          class="md:col-span-2"
          :maxlength="500"
          :label="$t('admin.plan.about')"
        />
        <UiSelect
          v-model="form.certificateTemplateId"
          small
          icon="award"
          :label="$t('admin.plan.certificate')"
          :options="[
            { value: '', label: $t('admin.plan.no_certificate') },
            ...(templates ?? []).map((row) => ({ value: row.id, label: row.name })),
          ]"
        />
        <UiInput
          v-model="form.minOptional"
          small
          type="number"
          icon="check"
          :max="100"
          :label="$t('admin.plan.min_optional')"
        />
      </div>
      <div class="mt-4 flex flex-wrap gap-x-7 gap-y-3 text-[14px] font-semibold">
        <span class="flex items-center gap-3">
          <UiSwitch v-model="form.isRequired" small :label="$t('admin.plan.node_required')" />
          {{ $t("admin.plan.node_required") }}
        </span>
        <span v-if="childLevel" class="flex items-center gap-3">
          <UiSwitch v-model="form.requireChildren" small :label="$t('admin.plan.children')" />
          {{ $t("admin.plan.children") }}
        </span>
        <span class="flex items-center gap-3">
          <UiSwitch v-model="form.open" small :label="$t('admin.plan.shown')" />
          {{ $t("admin.plan.shown") }}
        </span>
      </div>
      <div class="mt-5 flex flex-wrap gap-2">
        <UiButton type="submit" size="md" :loading="busy">{{ $t("common.save") }}</UiButton>
        <UiButton size="md" variant="plain" icon="clipboard-check" @click="openFinal">
          {{ $t(node.finalId ? "admin.plan.finals" : "admin.plan.add_final") }}
        </UiButton>
        <UiButton
          size="md"
          variant="plain"
          icon="copy"
          :disabled="busy"
          :title="dirty ? t('desk.switch') : undefined"
          @click="!dirty && duplicate()"
        >
          {{ $t("admin.plan.duplicate") }}
        </UiButton>
        <UiButton size="md" variant="danger" class="md:ms-auto" @click="removing = true">
          {{ $t("admin.delete") }}
        </UiButton>
      </div>
    </form>
    <AdminConfirm
      v-model="removing"
      :title="$t('admin.delete_title', { name: node.name })"
      :text="$t('admin.plan.delete_text')"
      :action="$t('admin.delete')"
      :busy="busy"
      @confirm="remove"
    />
  </AdminCard>
</template>
