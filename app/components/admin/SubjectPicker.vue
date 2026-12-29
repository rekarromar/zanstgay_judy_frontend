<script setup lang="ts">
import type { SubjectOption } from "~~/shared/types/admin";
const { rows } = defineProps<{ rows: SubjectOption[] }>();
const selected = defineModel<string>();
const search = ref("");
const word = computed(() => search.value.trim().toLowerCase());

// Exact names come first, so "الفقه" is not hidden below "أصول الفقه".
const isExact = (row: SubjectOption) => row.title.toLowerCase() === word.value;
const filtered = computed(() =>
  rows
    .filter((row) => [row.title, row.teacher, row.book, ...row.places].join(" ").toLowerCase().includes(word.value))
    .sort((a, b) => Number(isExact(b)) - Number(isExact(a))),
);
</script>

<template>
  <div class="space-y-3">
    <UiInput v-model="search" small icon="search" :label="$t('guide.find')" />
    <p class="rounded-xl bg-goldbg p-3 text-[14px] text-gold">{{ $t("guide.reuse") }}</p>
    <div class="max-h-[365px] space-y-2 overflow-y-auto p-1">
      <button
        v-for="row in filtered"
        :key="row.id"
        type="button"
        class="flex w-full items-start gap-3 rounded-xl border p-3 text-start hover:bg-wash"
        :class="row.id === selected ? 'border-acc bg-wash' : 'border-line'"
        :aria-pressed="selected === row.id"
        @click="selected = row.id"
      >
        <UiSubjectIcon :subject="row" />
        <span class="min-w-0 flex-1">
          <b class="block text-[16px]">{{ row.title }}</b>
          <span v-for="place in row.places" :key="place" class="block text-[14px] text-acc">{{ place }}</span>
          <span v-if="!row.uses" class="block text-[14px] text-acc">{{ $t("guide.noPlace") }}</span>
          <span class="block text-[14px] text-mut">
            {{ row.teacher || $t("admin.plan.no_teacher") }} · {{ row.book || $t("guide.noSource") }}
          </span>
        </span>
        <Icon v-if="selected === row.id" name="lucide:circle-check" class="text-[22px] text-acc" />
      </button>
      <UiEmpty v-if="!filtered.length" icon="search" :text="$t('admin.nothing_found')" />
    </div>
  </div>
</template>
