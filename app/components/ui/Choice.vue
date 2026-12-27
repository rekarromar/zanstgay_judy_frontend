<!-- <UiChoice v-model="gender" value="male">نێر</UiChoice> → radio in the shape of an input -->
<script setup lang="ts">
const { value } = defineProps<{ value: string; name?: string; disabled?: boolean; small?: boolean }>();
const model = defineModel<string | null>();
const on = computed(() => model.value === value);
</script>

<template>
  <label
    class="flex items-center font-semibold text-ink transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-acc"
    :class="[
      small ? 'min-h-[45px] gap-2.5 rounded-[10px] px-3.5 text-[15px]' : 'min-h-[54px] gap-3 rounded-xl px-4 text-body',
      on ? 'bg-wash ring-2 ring-pri' : 'bg-card ring-1 ring-field',
      disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
    ]"
  >
    <input v-model="model" type="radio" class="sr-only" :value="value" :name="name" :disabled="disabled" />
    <span
      class="grid size-6 shrink-0 place-items-center rounded-full"
      :class="on ? 'bg-pri text-white' : 'border border-field'"
    >
      <Icon v-if="on" name="lucide:check" class="text-[14px]" />
    </span>
    <span class="min-w-0 py-2.5"><slot /></span>
  </label>
</template>
