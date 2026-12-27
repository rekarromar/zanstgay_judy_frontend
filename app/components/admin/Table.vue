<!-- <AdminTable :columns="[{ key: 'name', label: 'ناو', width: '30%' }]" :rows="rows" @open="show"> <template #name="{ row }">…</template> <template #phone="{ row }">…</template> </AdminTable> → table; `phone` is one row on a phone, `wide` columns hide on a tablet -->
<script setup lang="ts" generic="T extends { id: string }">
defineProps<{
  columns: Array<{ key: string; label?: string; width?: string; wide?: boolean }>;
  rows: T[];
  opens?: boolean;
  active?: string | null;
  tall?: boolean;
  low?: boolean;
}>();
defineEmits<{ open: [row: T] }>();
</script>

<template>
  <div>
    <table class="w-full table-fixed text-[14.5px] leading-6 max-md:hidden">
      <thead>
        <tr class="h-[45px] border-b border-line">
          <th
            v-for="column in columns"
            :key="column.key"
            class="whitespace-nowrap px-2.5 text-start text-[13.5px] font-semibold text-mut first:ps-[25px] last:pe-[25px]"
            :class="column.wide && 'max-xl:hidden'"
            :style="{ width: column.width }"
          >
            {{ column.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in rows"
          :key="row.id"
          class="border-b border-line last:border-0"
          :class="[
            low ? 'h-[50px]' : tall ? 'h-[65px]' : 'h-[61px]',
            opens && 'cursor-pointer hover:bg-wash/50',
            active === row.id && 'bg-wash/60',
          ]"
          @click="opens && $emit('open', row)"
        >
          <td
            v-for="column in columns"
            :key="column.key"
            class="px-2.5 first:ps-[25px] last:pe-[25px]"
            :class="column.wide && 'max-xl:hidden'"
          >
            <slot :name="column.key" :row="row" />
          </td>
        </tr>
      </tbody>
    </table>
    <ul class="md:hidden">
      <li
        v-for="row in rows"
        :key="row.id"
        class="border-b border-line px-4 py-3.5 last:border-0"
        :class="opens && 'cursor-pointer'"
        @click="opens && $emit('open', row)"
      >
        <slot name="phone" :row="row" />
      </li>
    </ul>
  </div>
</template>
