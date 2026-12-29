<!-- <UiSubjectIcon :subject="item" /> → icon of a subject in the colour of its field; sizes: small, medium, large -->
<script setup lang="ts">
const { subject, size = "medium" } = defineProps<{
  subject: { title: string; field: string | null; icon?: string | null };
  size?: "small" | "medium" | "large";
}>();
const SIZES = {
  small: "size-7 rounded-lg text-[16px]",
  medium: "size-10 rounded-xl text-[21px]",
  large: "size-12 rounded-xl text-[25px]",
};
const file = computed(() => iconFile(subject.icon));
</script>

<template>
  <span
    class="subject-icon inline-grid shrink-0 place-items-center"
    :class="[SIZES[size], file && 'uploaded']"
    :style="{ '--field': fieldColor(subject.field) }"
  >
    <img v-if="file" :src="file" alt="" class="size-full rounded-[inherit] object-contain" />
    <Icon v-else :name="`lucide:${subjectIcon(subject)}`" />
  </span>
</template>

<style scoped>
.subject-icon {
  color: var(--field);
  background: color-mix(in srgb, var(--field) 15%, var(--card));
}
.uploaded {
  background: var(--card);
  overflow: hidden;
}
</style>
