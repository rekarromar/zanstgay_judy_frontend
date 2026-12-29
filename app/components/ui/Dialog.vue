<!-- <UiDialog v-model="open" title="ڕەتکردنەوە"> … <template #foot> buttons </template> </UiDialog> → window over the blurred page -->
<script setup lang="ts">
defineProps<{ title: string; text?: string; wide?: boolean }>();
const open = defineModel<boolean>();
const titleId = useId();
const box = ref<HTMLDialogElement | null>(null);

// The native dialog keeps focus inside and closes with Escape.
watch(
  [open, box],
  () => {
    if (!box.value) return;
    if (open.value && !box.value.open) box.value.showModal();
    if (!open.value && box.value.open) box.value.close();
  },
  { flush: "post" },
);
</script>

<template>
  <Teleport to="body">
    <dialog
      v-if="open"
      ref="box"
      class="m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] overflow-y-auto rounded-[22px] glass-panel p-6 text-ink shadow-2xl backdrop:bg-[rgb(20_32_48/.45)] backdrop:backdrop-blur-[8px] md:p-7"
      :class="wide ? 'max-w-[760px]' : 'max-w-[520px]'"
      :aria-labelledby="titleId"
      @cancel.prevent="open = false"
      @click.self="open = false"
    >
      <header class="flex items-start gap-4">
        <div class="min-w-0 flex-1">
          <h2 :id="titleId" class="text-[21px] font-bold leading-[1.6] [overflow-wrap:anywhere]">{{ title }}</h2>
          <p v-if="text" class="text-[15px] leading-7 text-mut">{{ text }}</p>
        </div>
        <button
          type="button"
          class="-m-1.5 grid size-9 shrink-0 place-items-center rounded-lg text-mut hover:bg-wash hover:text-ink"
          :aria-label="$t('common.close')"
          @click="open = false"
        >
          <Icon name="lucide:x" class="text-[20px]" />
        </button>
      </header>
      <div class="mt-5"><slot /></div>
      <footer v-if="$slots.foot" class="mt-6 flex flex-wrap gap-3"><slot name="foot" /></footer>
    </dialog>
  </Teleport>
</template>
