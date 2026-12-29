<script setup lang="ts">
import type { AttendanceDetail, AttendanceRow, MarkStatus } from "~~/shared/types/attendance";

definePageMeta({ layout: "admin", middleware: "admin-auth" });
const { t } = useI18n();
const api = useApi();
const { run, busy } = useAction();
const id = useRoute().params.id as string;
const { data, error, loading, refresh } = useLoad<AttendanceDetail>(`/admin/attendance/${id}`);
useHead({ title: () => data.value?.title ?? t("attendance.title") });
const editing = ref(false);
const removing = ref(false);
const came = computed(() => (data.value ? data.value.present + data.value.late : 0));
const choices = computed(() => MARKS.map((value) => ({ value, label: t(`attendance.status.${value}`) })));

// While the link works, new students appear by themselves.
useIntervalFn(() => data.value?.secondsLeft && !document.hidden && !busy.value && refresh(), 4000);

async function mark(row: AttendanceRow, status: MarkStatus | undefined) {
  await run(() => api.put(`/admin/attendance/${id}/marks/${row.userId}`, { status }));
  await refresh();
}

async function remove() {
  if (await run(() => api.delete(`/admin/attendance/${id}`), t("attendance.removed")))
    await navigateTo("/admin/attendance");
}

const how = (row: AttendanceRow) =>
  row.markedAt
    ? t(row.source === "link" ? "attendance.by_link" : "attendance.by_staff", { time: clockLong(row.markedAt) })
    : t(row.status === "waiting" ? "attendance.status.waiting" : "attendance.not_entered");
</script>

<template>
  <div>
    <UiLoadError v-if="error && !data" :error="error" @retry="refresh()" />
    <UiSkeleton v-else-if="loading || !data" class="h-[600px] rounded-2xl" />
    <template v-else>
      <AdminHead
        :title="data.title"
        :text="`${data.cohort}، ${weekday(data.day)} ${longDate(data.day)}`"
        back="/admin/attendance"
        :back-text="$t('attendance.title')"
      >
        <UiButton size="md" variant="danger" icon="trash-2" @click="removing = true">
          {{ $t("attendance.remove") }}
        </UiButton>
        <UiButton size="md" variant="plain" icon="pencil" @click="editing = true">{{ $t("attendance.edit") }}</UiButton>
      </AdminHead>
      <div class="grid items-start gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <AttendanceLinkCard :form="data" class="xl:order-2" @changed="refresh()" />
        <AdminCard
          flush
          :title="$t('attendance.came', { count: num(came), total: num(data.rows.length) })"
          :text="$t('attendance.by_hand')"
        >
          <ul>
            <li
              v-for="row in data.rows"
              :key="row.userId"
              class="flex flex-wrap items-center gap-x-4 gap-y-2.5 border-t border-line px-4 py-3 md:px-[25px]"
            >
              <AdminPerson class="min-w-[180px] flex-1" :name="row.name" :text="how(row)" />
              <AdminSegment
                class="max-md:w-full max-md:[&>button]:flex-1 max-md:[&>button]:px-1"
                :model-value="row.status === 'waiting' ? undefined : (row.status ?? undefined)"
                :options="choices"
                :label="row.name"
                :disabled="busy"
                @update:model-value="mark(row, $event)"
              />
            </li>
          </ul>
          <UiEmpty v-if="!data.rows.length" icon="map-pin" :text="$t('attendance.no_students')" />
        </AdminCard>
      </div>
      <AttendanceFormDialog v-model="editing" :form="data" @saved="refresh()" />
      <AdminConfirm
        v-model="removing"
        :title="$t('attendance.remove')"
        :text="$t('attendance.remove_text', { title: data.title })"
        :action="$t('attendance.remove')"
        :busy="busy"
        @confirm="remove"
      />
    </template>
  </div>
</template>
