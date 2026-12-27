<!-- <AdminPageFields v-model="page.goal" :fields="[{ key: 'title', kind: 'line' }]" /> → form of one section of the main page -->
<script setup lang="ts">
import type { PageField } from "~~/shared/types/admin";

defineProps<{ fields: PageField[] }>();
const part = defineModel<Record<string, any>>({ required: true });
const set = (key: string, value: unknown) => (part.value = { ...part.value, [key]: value });
const rows = (key: string): any[] => part.value[key] ?? [];
const change = (key: string, index: number, value: unknown) =>
  set(
    key,
    rows(key).map((row, i) => (i === index ? value : row)),
  );
</script>

<template>
  <div class="space-y-4">
    <template v-for="field in fields" :key="field.key">
      <UiInput
        v-if="field.kind === 'line'"
        small
        icon="pencil"
        :model-value="part[field.key]"
        :label="$t(`admin.page.field.${field.label ?? field.key}`)"
        @update:model-value="set(field.key, $event)"
      />
      <UiInput
        v-else-if="field.kind === 'area' || field.kind === 'quran'"
        small
        :rows="String(part[field.key] ?? '').length > 90 ? 5 : 2"
        :quran="field.kind === 'quran'"
        :model-value="part[field.key]"
        :label="$t(`admin.page.field.${field.label ?? field.key}`)"
        @update:model-value="set(field.key, $event)"
      />
      <UiInput
        v-else-if="field.kind === 'number'"
        small
        type="number"
        icon="hash"
        :model-value="part[field.key]"
        :label="$t(`admin.page.field.${field.label ?? field.key}`)"
        @update:model-value="set(field.key, Number($event) || 0)"
      />
      <div v-else-if="field.kind === 'cards'" class="space-y-2">
        <details v-for="(row, i) in rows(field.key)" :key="i" class="group rounded-[10px] border border-line">
          <summary class="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-[14px] font-semibold">
            <span class="flex-1">{{ row.name || row.title || $t("admin.page.stage", { number: num(i + 1) }) }}</span>
            <Icon name="lucide:chevron-down" class="text-[17px] text-mut transition-transform group-open:rotate-180" />
          </summary>
          <AdminPageFields
            class="px-3 pb-3"
            :fields="field.fields ?? []"
            :model-value="row"
            @update:model-value="change(field.key, i, $event)"
          />
        </details>
      </div>
      <fieldset v-else class="min-w-0">
        <legend class="mb-1.5 text-[14px] font-semibold leading-6">
          {{ $t(`admin.page.field.${field.label ?? field.key}`) }}
        </legend>
        <div v-for="(row, i) in rows(field.key)" :key="i" class="mb-2 flex items-start gap-1.5">
          <div class="min-w-0 flex-1 space-y-1.5">
            <template v-if="field.kind === 'pairs'">
              <UiInput
                small
                :model-value="row[0]"
                :aria-label="$t(`admin.page.field.${field.label ?? field.key}`)"
                @update:model-value="change(field.key, i, [$event, row[1]])"
              />
              <UiInput
                small
                :rows="2"
                :model-value="row[1]"
                @update:model-value="change(field.key, i, [row[0], $event])"
              />
            </template>
            <UiInput v-else small :rows="2" :model-value="row" @update:model-value="change(field.key, i, $event)" />
          </div>
          <button
            type="button"
            class="mt-1.5 grid size-8 place-items-center text-mut hover:text-clay"
            :aria-label="$t('admin.delete')"
            @click="
              set(
                field.key,
                rows(field.key).filter((_, n) => n !== i),
              )
            "
          >
            <Icon name="lucide:x" class="text-[17px]" />
          </button>
        </div>
        <button
          type="button"
          class="text-[14px] font-semibold text-acc hover:underline"
          @click="set(field.key, [...rows(field.key), field.kind === 'pairs' ? ['', ''] : ''])"
        >
          {{ $t("admin.add") }}
        </button>
      </fieldset>
    </template>
  </div>
</template>
