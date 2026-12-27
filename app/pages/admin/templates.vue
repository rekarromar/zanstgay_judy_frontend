<script setup lang="ts">
interface Template {
  id: string;
  name: string;
  placement: { signature?: string } | null;
}

definePageMeta({ layout: "admin", middleware: "admin-auth", role: "manager" });
const { t } = useI18n();
useHead({ title: () => t("admin.templates.title") });
const api = useApi();
const { run, busy } = useAction();
const { data, error, loading, refresh } = useLoad<Template[]>("/admin/certificate-templates");
const dialog = reactive({ open: false, row: null as Template | null });
const form = reactive({ name: "", signature: "" });

function open(row: Template | null) {
  Object.assign(form, { name: row?.name ?? "", signature: row?.placement?.signature ?? "" });
  Object.assign(dialog, { open: true, row });
}

async function save() {
  const row = dialog.row;
  const body = { name: form.name.trim(), placement: { ...row?.placement, signature: form.signature.trim() } };
  if (
    !(await run(
      () =>
        row
          ? api.patch(`/admin/certificate-templates/${row.id}`, body)
          : api.post("/admin/certificate-templates", body),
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
    <AdminHead
      :title="$t('admin.templates.title')"
      :text="$t('admin.templates.text')"
      back="/admin/certificates"
      :back-text="$t('admin.menu.certificates')"
    >
      <UiButton size="md" icon="plus" @click="open(null)">{{ $t("admin.templates.new") }}</UiButton>
    </AdminHead>
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading" class="h-[420px] rounded-2xl" />
    <div v-else class="grid gap-4 md:grid-cols-2 md:gap-6">
      <AdminCard v-for="row in data" :key="row.id" :title="row.name">
        <template #side>
          <UiButton size="sm" variant="plain" @click="open(row)">{{ $t("admin.edit") }}</UiButton>
        </template>
        <CertificateCard
          class="mt-4"
          :name="$t('admin.certificates.example')"
          :title="row.name"
          serial="JD-0-0000"
          :signature="row.placement?.signature"
        />
      </AdminCard>
    </div>
    <UiDialog v-model="dialog.open" wide :title="dialog.row?.name ?? $t('admin.templates.new')">
      <form class="space-y-4" @submit.prevent="save">
        <CertificateCard
          class="mx-auto max-w-[460px]"
          :name="$t('admin.certificates.example')"
          :title="form.name"
          serial="JD-0-0000"
          :signature="form.signature"
        />
        <div class="grid gap-3 md:grid-cols-2">
          <UiInput v-model="form.name" small required icon="award" :maxlength="100" :label="$t('admin.name')" />
          <UiInput
            v-model="form.signature"
            small
            icon="pencil"
            :maxlength="80"
            :label="$t('admin.templates.signature')"
            :placeholder="$t('certificates.signature')"
          />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <UiButton type="submit" size="form" :loading="busy">{{ $t("common.save") }}</UiButton>
          <UiButton size="form" variant="plain" @click="dialog.open = false">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
