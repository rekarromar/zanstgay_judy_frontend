<!-- <AdminPlanSectionDialog v-model="open" :section="section" :subject-id="id" @done="refresh()" /> → name of a section with its files and notes -->
<script setup lang="ts">
const { section, subjectId } = defineProps<{
  section: { id: string; title: string; resources: Array<{ id: string; kind: "file" | "note"; title: string }> } | null;
  subjectId: string;
}>();
const emit = defineEmits<{ done: [] }>();
const open = defineModel<boolean>();
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const title = ref("");
const removing = ref(false);
const adding = ref<"file" | "note" | null>(null);
const extra = reactive({ title: "", filePath: null as string | null, content: "" });

watch(open, (on) => {
  if (!on) return;
  title.value = section?.title ?? "";
  removing.value = false;
  adding.value = null;
});

async function save() {
  if (
    !(await run(
      () =>
        section
          ? api.patch(`/admin/sections/${section.id}`, { title: title.value.trim() })
          : api.post(`/admin/subjects/${subjectId}/sections`, { title: title.value.trim() }),
      t("common.saved"),
    ))
  )
    return;
  open.value = false;
  emit("done");
}

async function remove() {
  if (!removing.value) return void (removing.value = true);
  if (!(await run(() => api.delete(`/admin/sections/${section!.id}`), t("admin.deleted")))) return;
  open.value = false;
  emit("done");
}

async function addExtra() {
  const body =
    adding.value === "file"
      ? { kind: "file", title: extra.title.trim(), filePath: extra.filePath }
      : { kind: "note", title: extra.title.trim(), content: extra.content };
  if (!(await run(() => api.post(`/admin/sections/${section!.id}/resources`, body), t("common.saved")))) return;
  Object.assign(extra, { title: "", filePath: null, content: "" });
  adding.value = null;
  emit("done");
}

async function removeExtra(id: string) {
  if (await run(() => api.delete(`/admin/resources/${id}`), t("admin.deleted"))) emit("done");
}
</script>

<template>
  <UiDialog v-model="open" :title="$t(section ? 'admin.plan.edit_section' : 'admin.plan.new_section')">
    <form @submit.prevent="save">
      <UiInput v-model="title" small required icon="layers" :maxlength="200" :label="$t('admin.plan.section_name')" />
      <div class="mt-4 flex flex-wrap gap-2">
        <UiButton type="submit" size="form" class="flex-1" :loading="busy">{{ $t("common.save") }}</UiButton>
        <UiButton size="form" variant="plain" class="flex-1" @click="open = false">{{ $t("admin.cancel") }}</UiButton>
        <UiButton v-if="section" size="form" variant="danger" :disabled="busy" @click="remove">
          {{ $t(removing ? "admin.delete_sure" : "admin.delete") }}
        </UiButton>
      </div>
    </form>
    <section v-if="section" class="mt-6 border-t border-line pt-4">
      <h3 class="font-bold">{{ $t("admin.plan.extras") }}</h3>
      <ul>
        <li
          v-for="row in section.resources"
          :key="row.id"
          class="flex items-center gap-3 border-b border-line py-2 text-[14px]"
        >
          <Icon :name="row.kind === 'file' ? 'lucide:file-text' : 'lucide:pencil'" class="text-[18px] text-acc" />
          <span class="flex-1">{{ row.title }}</span>
          <button
            type="button"
            class="grid size-8 place-items-center text-mut hover:text-clay"
            :aria-label="$t('admin.delete')"
            @click="removeExtra(row.id)"
          >
            <Icon name="lucide:x" class="text-[17px]" />
          </button>
        </li>
      </ul>
      <div v-if="!adding" class="mt-3 flex gap-2">
        <UiButton size="sm" variant="plain" icon="plus" @click="adding = 'file'">{{ $t("admin.file") }}</UiButton>
        <UiButton size="sm" variant="plain" icon="plus" @click="adding = 'note'">{{ $t("admin.note") }}</UiButton>
      </div>
      <form v-else class="mt-3 space-y-3" @submit.prevent="addExtra">
        <UiInput v-model="extra.title" small required :maxlength="200" :label="$t('admin.name')" />
        <AdminUpload v-if="adding === 'file'" v-model="extra.filePath" :label="$t('admin.pdf')" />
        <UiInput v-else v-model="extra.content" small :rows="4" :maxlength="10000" :label="$t('admin.text')" />
        <div class="flex gap-2">
          <UiButton
            type="submit"
            size="sm"
            :disabled="adding === 'file' ? !extra.filePath : !extra.content.trim()"
            :loading="busy"
          >
            {{ $t("admin.add") }}
          </UiButton>
          <UiButton size="sm" variant="plain" @click="adding = null">{{ $t("admin.cancel") }}</UiButton>
        </div>
      </form>
    </section>
  </UiDialog>
</template>
