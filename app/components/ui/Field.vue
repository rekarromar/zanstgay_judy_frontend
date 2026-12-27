<!-- <UiField label="ناو" error="..."> <input> </UiField> → label above, help or error below -->
<script setup lang="ts">
defineProps<{ label?: string; help?: string; error?: string | null; for?: string; small?: boolean }>();
</script>

<template>
  <div>
    <label
      v-if="label"
      :for="$props.for"
      class="block font-semibold text-ink"
      :class="small ? 'mb-1.5 text-[14px] leading-6' : 'mb-2.5 text-[15px] leading-6'"
    >
      {{ label }}
    </label>
    <slot />
    <p v-if="error" class="mt-2 text-[15px] leading-6 text-clay" role="alert">{{ error }}</p>
    <p v-else-if="help" class="mt-2 text-[15px] leading-6 text-mut">{{ help }}</p>
  </div>
</template>
