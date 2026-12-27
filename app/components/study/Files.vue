<!-- <StudyFiles :files="item.files" /> → books, files, notes and links of open sections -->
<script setup lang="ts">
import type { StudyFile } from "~~/shared/types/study";

defineProps<{ files: StudyFile[] }>();
const slug = useRoute().params.slug;
const { download } = useDownload();
const note = ref<StudyFile | null>(null);
const ICONS = { book: "book-open", file: "file-text", note: "file-text", link: "link" };

// Open a file in the way its kind asks for.
function open(file: StudyFile) {
  if (file.kind === "note") note.value = file;
  else if (file.kind === "link") window.open(file.content, "_blank", "noopener");
  else void download(`/programs/${slug}/${file.kind === "book" ? "books" : "resources"}/${file.id}/file`, file.title);
}
</script>

<template>
  <UiCard>
    <h2 class="text-h3 font-bold">{{ $t("study.files") }}</h2>
    <button
      v-for="file in files"
      :key="file.id"
      type="button"
      class="flex w-full items-center gap-4 border-b border-line py-[17px] text-start last:border-0 last:pb-1"
      @click="open(file)"
    >
      <Icon :name="`lucide:${ICONS[file.kind]}`" class="shrink-0 text-[22px] text-acc" />
      <span class="min-w-0 flex-1 truncate text-body leading-7">{{ file.title }}</span>
      <span v-if="file.kind === 'book' || file.kind === 'file'" class="text-[15px] font-semibold text-mut">PDF</span>
      <Icon
        :name="`lucide:${file.kind === 'note' ? 'eye' : file.kind === 'link' ? 'external-link' : 'download'}`"
        class="shrink-0 text-[20px] text-acc"
      />
    </button>
    <UiDialog :model-value="!!note" :title="note?.title ?? ''" @update:model-value="note = null">
      <p class="whitespace-pre-line text-body">{{ note?.content }}</p>
    </UiDialog>
  </UiCard>
</template>
