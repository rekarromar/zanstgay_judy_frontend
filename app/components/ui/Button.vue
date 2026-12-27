<!-- <UiButton icon="download" @click="save">پاشەکەوتکردن</UiButton> → main button; variants: main, plain, light, glass, danger, link -->
<script setup lang="ts">
import { NuxtLink } from "#components";

const {
  variant = "main",
  size = "lg",
  type = "button",
} = defineProps<{
  variant?: "main" | "plain" | "light" | "glass" | "danger" | "wash";
  size?: "lg" | "form" | "md" | "sm";
  to?: string;
  href?: string;
  icon?: string;
  iconEnd?: string;
  type?: "button" | "submit";
  loading?: boolean;
  disabled?: boolean;
  block?: boolean;
}>();

const VARIANTS = {
  main: "btn-main hover:brightness-110",
  plain: "border border-field bg-card text-acc hover:bg-wash",
  light: "btn-light hover:brightness-95",
  glass: "glass-flat text-white hover:bg-white/20",
  danger: "bg-claybg text-clay hover:brightness-95",
  wash: "bg-wash text-acc hover:brightness-95",
};
const SIZES = {
  lg: "h-13 gap-2.5 rounded-xl px-6 text-[16px]",
  form: "h-12 gap-2 rounded-[10px] px-5 text-[15.5px]",
  md: "h-10.5 gap-2 rounded-[10px] px-4 text-[14.5px]",
  sm: "h-[35px] gap-1.5 rounded-[9px] px-3 text-[13.5px]",
};
const ICONS = { lg: "text-[20px]", form: "text-[20px]", md: "text-[20px]", sm: "text-[20px]" };
</script>

<template>
  <component
    :is="to && !disabled ? NuxtLink : href && !disabled ? 'a' : 'button'"
    :to="to"
    :href="href"
    :type="to || href ? undefined : type"
    :target="href ? '_blank' : undefined"
    :rel="href ? 'noopener' : undefined"
    :disabled="to || href ? undefined : disabled || loading"
    :aria-busy="loading || undefined"
    class="inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-semibold leading-none transition-[filter,background-color,transform] active:translate-y-px disabled:opacity-55"
    :class="[VARIANTS[variant], SIZES[size], block && 'w-full']"
  >
    <Icon v-if="loading" name="lucide:loader-circle" class="animate-spin" :class="ICONS[size]" />
    <Icon v-else-if="icon" :name="`lucide:${icon}`" :class="ICONS[size]" />
    <span><slot /></span>
    <Icon v-if="iconEnd" :name="`lucide:${iconEnd}`" :class="ICONS[size]" />
  </component>
</template>
