<!-- <AdminPager v-model="page" :limit="8" :total="64" /> → ١ بۆ ٨ لە ٦٤ with back and next -->
<script setup lang="ts">
const { limit, total } = defineProps<{ limit: number; total: number }>();
const page = defineModel<number>({ required: true });
const last = computed(() => Math.max(1, Math.ceil(total / limit)));
</script>

<template>
  <div class="flex items-center justify-between border-t border-line px-4 py-3 md:px-[25px]">
    <p class="text-[14px] text-mut">
      {{
        $t("admin.range", {
          from: num(total ? (page - 1) * limit + 1 : 0),
          to: num(Math.min(total, page * limit)),
          total: num(total),
        })
      }}
    </p>
    <div class="flex gap-2">
      <UiButton variant="plain" size="sm" icon="chevron-right" :disabled="page < 2" @click="page--">
        {{ $t("admin.previous") }}
      </UiButton>
      <UiButton variant="plain" size="sm" :disabled="page >= last" @click="page++">
        {{ $t("admin.following") }}
      </UiButton>
    </div>
  </div>
</template>
