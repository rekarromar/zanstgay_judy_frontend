<!-- <AdminIconPicker v-model="form.icon" :subject="form" /> → choose the icon of a subject; null lets the site pick one -->
<script setup lang="ts">
const { subject } = defineProps<{ subject: { title: string; field: string } }>();
const icon = defineModel<string | null>();
const open = ref(false);

function choose(value: string | null) {
  icon.value = value;
  open.value = false;
}
</script>

<template>
  <UiField small :label="$t('admin.plan.icon')">
    <button
      type="button"
      class="flex h-[45px] w-full items-center gap-2.5 rounded-[10px] border border-field bg-card px-2.5 text-start text-[15px] hover:border-acc"
      @click="open = true"
    >
      <UiSubjectIcon size="small" :subject="{ ...subject, icon }" />
      <span class="flex-1">{{ $t(icon ? "admin.plan.icon_chosen" : "admin.plan.icon_auto") }}</span>
      <Icon name="lucide:pencil" class="text-[17px] text-acc" />
    </button>
    <UiDialog v-model="open" :title="$t('admin.plan.icon')" :text="subject.title">
      <div class="grid grid-cols-6 gap-2">
        <button
          v-for="name in SUBJECT_ICONS"
          :key="name"
          type="button"
          class="grid aspect-square place-items-center rounded-xl hover:bg-wash"
          :class="name === icon && 'ring-2 ring-pri'"
          :aria-label="name"
          :aria-pressed="name === icon"
          @click="choose(name)"
        >
          <UiSubjectIcon :subject="{ ...subject, icon: name }" />
        </button>
      </div>
      <UiButton size="form" variant="plain" block class="mt-4" @click="choose(null)">
        {{ $t("admin.plan.icon_auto") }}
      </UiButton>
    </UiDialog>
  </UiField>
</template>
