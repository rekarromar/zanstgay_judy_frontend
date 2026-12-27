<!-- <AuthFoot text="هەژمارت نییە؟" link="ناونووسین" to="/signup" /> → question and link under a form -->
<script setup lang="ts">
defineProps<{ text: string; link: string; to?: string | object }>();
defineEmits<{ go: [] }>();
</script>

<template>
  <p class="mt-[17px] text-center text-body text-mut">
    {{ text }}
    <NuxtLink v-if="to" :to="to" class="ms-1 font-semibold text-acc hover:underline">{{ link }}</NuxtLink>
    <button v-else type="button" class="ms-1 font-semibold text-acc hover:underline" @click="$emit('go')">
      {{ link }}
    </button>
  </p>
</template>
