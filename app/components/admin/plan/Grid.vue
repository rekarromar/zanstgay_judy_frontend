<!-- <AdminPlanGrid :items="subjects" kind="subject" @open="…" @add="…" @sort="…" /> → cards of the subjects or the books of a term; drag to reorder -->
<script setup lang="ts">
import type { PlanItem } from "~~/shared/types/admin";

const { items, kind } = defineProps<{ items: PlanItem[]; kind: "subject" | "reading" }>();
const emit = defineEmits<{ open: [id: string]; add: []; sort: [ids: string[]] }>();
// A copy that changes while a card is dragged; new data puts the saved order back.
const rows = ref<PlanItem[]>([]);
watch(
  () => items,
  () => (rows.value = [...items]),
  { immediate: true },
);
</script>

<template>
  <div class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,230px),1fr))] gap-3 md:gap-4">
    <article
      v-for="(item, i) in rows"
      :key="item.id"
      :data-sort="i"
      class="relative rounded-2xl glass-card transition-shadow hover:shadow-lg"
    >
      <AdminGrip
        class="absolute end-3 top-4 z-10"
        :index="i"
        :label="item.title"
        @move="(from, to) => (rows = moved(rows, from, to))"
        @drop="
          emit(
            'sort',
            rows.map((row) => row.id),
          )
        "
      />
      <button type="button" class="flex size-full flex-col p-4 text-start" @click="emit('open', item.id)">
        <UiSubjectIcon size="large" :subject="kind === 'reading' ? { ...item, icon: 'book' } : item" />
        <b class="mt-3 block text-[16px] font-semibold leading-[26px]">{{ item.title }}</b>
        <span class="text-[13.5px] leading-6 text-mut">
          {{ kind === "reading" ? item.author : (item.teacher ?? $t("admin.plan.no_teacher")) }}
        </span>
        <span v-if="item.sourceTitle" class="mt-1 line-clamp-2 text-[13px] text-mut">{{ item.sourceTitle }}</span>
        <span class="mt-auto flex flex-wrap gap-1.5 pt-3">
          <template v-if="kind === 'subject'">
            <UiChip small :tone="item.lessons ? 'info' : 'clay'">
              {{ $t("admin.plan.lessons_count", { count: num(item.lessons) }) }}
            </UiChip>
            <UiChip v-if="item.subjectStatus === 'draft'" small tone="gold">{{ $t("admin.draft") }}</UiChip>
            <UiChip v-if="item.missing" small tone="clay" icon="video-off">{{ num(item.missing) }}</UiChip>
          </template>
          <template v-else>
            <UiChip small :tone="item.pageCount ? 'info' : 'clay'">
              {{
                item.pageCount
                  ? $t("admin.plan.pages_count", { count: num(item.pageCount) })
                  : $t("admin.plan.no_pages")
              }}
            </UiChip>
            <UiChip small :tone="item.hasFile ? 'ok' : 'clay'">
              {{ $t(item.hasFile ? "admin.books.has_file" : "admin.books.no_file") }}
            </UiChip>
          </template>
          <UiChip v-if="!item.isRequired" small tone="off">{{ $t("admin.plan.optional") }}</UiChip>
        </span>
      </button>
    </article>
    <button
      type="button"
      class="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-field p-4 text-[15px] font-semibold text-acc hover:bg-wash"
      @click="emit('add')"
    >
      <Icon name="lucide:plus" class="text-[26px]" />
      {{ $t(kind === "reading" ? "admin.plan.add_book" : "admin.plan.add_subject") }}
    </button>
  </div>
</template>
