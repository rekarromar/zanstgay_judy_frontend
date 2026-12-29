<!-- <AdminPlanReading :item="item" :program-id="id" @done="refresh()" /> → a book to read inside a term -->
<script setup lang="ts">
import type { PlanItem } from "~~/shared/types/admin";

const { item, programId } = defineProps<{ item: PlanItem; programId: string }>();
const emit = defineEmits<{ done: [chosen?: string] }>();
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const removing = ref(false);
const { data: books, refresh } =
  useLoad<Array<{ id: string; pageCount: number | null; hasFile: boolean }>>("/admin/books");
const book = computed(() => books.value?.find((row) => row.id === item.bookId));
const unlock = ref<number | null>(item.unlockPercent);
const pages = ref<number | null>(null);
const file = ref<string | null>(null);
watch(book, (row) => (pages.value = row?.pageCount ?? null), { immediate: true });
const changed = computed(
  () =>
    unlock.value !== item.unlockPercent || !!file.value || (pages.value || null) !== (book.value?.pageCount ?? null),
);
const deleted = ref(false);
useUnsaved(() => changed.value && !deleted.value);
const path = `/admin/programs/${programId}/nodes/${item.nodeId}/items/${item.id}`;

async function save(body: Record<string, unknown>) {
  if (await run(() => api.patch(path, body), t("common.saved"))) emit("done");
}

// The pages and the PDF belong to the book, the rest to its place in the term.
async function saveAll() {
  const saved = await run(async () => {
    await api.patch(`/admin/books/${item.bookId}`, {
      pageCount: pages.value || null,
      ...(file.value && { filePath: file.value }),
    });
    await api.patch(path, { unlockPercent: unlock.value ?? 0 });
    return true;
  }, t("common.saved"));
  if (!saved) return;
  file.value = null;
  await refresh();
  emit("done");
}

async function addExam() {
  const made = await run(() =>
    api.post<{ id: string }>("/admin/exams", {
      kind: "book_exam",
      bookId: item.bookId,
      title: t("admin.plan.book_exam"),
    }),
  );
  if (made) await navigateTo(`/admin/exams/${made.id}`);
}

async function remove() {
  if (await run(() => api.delete(path), t("admin.deleted"))) {
    deleted.value = true;
    emit("done", item.nodeId);
  }
}
</script>

<template>
  <AdminCard :title="item.title" :text="$t('admin.plan.reading')">
    <template v-if="book" #side>
      <UiChip small :tone="book.hasFile ? 'ok' : 'off'">
        {{ $t(book.hasFile ? "admin.books.has_file" : "admin.books.no_file") }}
      </UiChip>
    </template>
    <form class="mt-4 grid items-end gap-4 md:grid-cols-2" @submit.prevent="saveAll">
      <AdminUpload v-model="file" :label="$t(book?.hasFile ? 'admin.books.new_file' : 'admin.pdf')" />
      <UiInput
        v-model="pages"
        small
        type="number"
        icon="book-open"
        :max="20000"
        :label="$t('admin.books.pages')"
        :help="pages ? undefined : $t('admin.plan.pages_help')"
      />
      <UiInput v-model="unlock" small type="number" icon="lock" :max="100" :label="$t('admin.plan.unlock')" />
      <UiButton type="submit" size="form" class="justify-self-start" :disabled="!changed || !book" :loading="busy">
        {{ $t("common.save") }}
      </UiButton>
    </form>
    <p class="mt-4 flex items-center gap-3 text-[14px] font-semibold">
      <UiSwitch
        :model-value="item.isRequired"
        small
        :disabled="busy"
        :label="$t('admin.plan.book_required')"
        @update:model-value="save({ isRequired: $event })"
      />
      {{ $t("admin.plan.book_required") }}
    </p>
    <div class="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
      <UiButton v-if="!item.examId" size="sm" variant="plain" icon="clipboard-check" :disabled="busy" @click="addExam">
        {{ $t("admin.plan.add_book_exam") }}
      </UiButton>
      <UiButton v-else size="sm" variant="plain" icon="clipboard-check" :to="`/admin/exams/${item.examId}`">
        {{ $t("admin.plan.book_exam") }}
      </UiButton>
      <UiButton size="sm" variant="plain" icon="book-open" to="/admin/books">{{ $t("admin.books.title") }}</UiButton>
      <UiButton size="sm" variant="danger" class="md:ms-auto" @click="removing = true">
        {{ $t("admin.plan.take_out") }}
      </UiButton>
    </div>
    <AdminConfirm
      v-model="removing"
      :title="$t('admin.plan.take_out')"
      :text="$t('admin.plan.take_out_text', { name: item.title })"
      :action="$t('admin.delete')"
      :busy="busy"
      @confirm="remove"
    />
  </AdminCard>
</template>
