<!-- <UiToasts /> → short messages at the bottom; once in app.vue -->
<script setup lang="ts">
const { toasts } = useToast();
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 bottom-28 z-[80] flex flex-col items-center gap-2 px-4 xl:bottom-8"
    aria-live="polite"
  >
    <p
      v-for="toast in toasts"
      :key="toast.id"
      class="flex max-w-[520px] animate-[pop_.25s_ease-out] items-center gap-3 rounded-xl bg-deep px-5 py-3.5 text-[15px] font-semibold text-white shadow-xl"
    >
      <Icon
        :name="toast.kind === 'ok' ? 'lucide:check' : 'lucide:circle-alert'"
        class="shrink-0 text-[20px]"
        :class="toast.kind === 'ok' ? 'text-[#A9C79E]' : 'text-[#E8AE98]'"
      />
      {{ toast.text }}
    </p>
  </div>
</template>
