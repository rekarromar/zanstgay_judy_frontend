<script setup lang="ts">
interface Lesson {
  itemId: string;
  lessonId: string;
  subject: string;
  lesson: string;
  startsAt: string;
  state: "ready" | "no_link" | "hidden";
}
interface Overview {
  cohort: { status: string };
  term: { name: string; week: number; weeks: number } | null;
  nextDay: { day: string; lessons: Lesson[] } | null;
  waiting: Array<{
    kind: "requests" | "results" | "no_questions" | "certificates" | "quotes" | "nothing_open";
    count?: number;
    cohort?: string;
    cohortId?: string;
    oldest?: string;
    examId?: string;
    title?: string;
    parent?: string;
  }>;
  help: Array<{ id: string; name: string; kind: string; exam?: string; subject?: string; days?: number }>;
  numbers: {
    members: number;
    online: number;
    inPerson: number;
    active: number;
    progress: number;
    passRate: number | null;
  };
  subjects: Array<{ id: string; title: string; field: string; progress: number }>;
  weeks: Array<{ number: number; active: number; finished: boolean }>;
}

definePageMeta({ layout: "admin", middleware: "admin-auth", group: true });
const { t } = useI18n();
useHead({ title: () => t("admin.menu.overview") });
const auth = useAdminAuthStore();
const { data, error, loading, refresh } = useLoad<Overview>(() =>
  auth.cohortId ? `/admin/overview?cohortId=${auth.cohortId}` : null,
);

const today = computed(() => {
  const term = data.value?.term;
  const day = `${weekday(new Date())}، ${monthDate(new Date())}`;
  return term ? t("admin.overview.today", { day, term: term.name, week: num(term.week), weeks: num(term.weeks) }) : day;
});
const ready = computed(() => data.value?.nextDay?.lessons.filter((row) => row.state === "ready").length ?? 0);
const STATES = { ready: "text-[#b7d3ac]", no_link: "text-[#f2bda9]", hidden: "text-[#ebcf9c]" };

const LOOKS = {
  requests: ["mail", "bg-wash text-acc"],
  results: ["clipboard-check", "bg-goldbg text-gold"],
  no_questions: ["file-text", "bg-claybg text-clay"],
  quotes: ["sun", "bg-wash text-acc"],
  certificates: ["award", "bg-goldbg text-gold"],
  nothing_open: ["calendar", "bg-claybg text-clay"],
};
const waiting = computed(() =>
  (data.value?.waiting ?? []).map((row, i) => ({
    ...row,
    id: `${row.kind}${i}`,
    icon: LOOKS[row.kind][0],
    look: LOOKS[row.kind][1],
    head: t(row.kind === "quotes" && !row.count ? "admin.waiting.quotes.none" : `admin.waiting.${row.kind}.title`, {
      count: num(row.count),
      title: row.title,
    }),
    text: t(row.kind === "quotes" && !row.count ? "admin.waiting.quotes.none_text" : `admin.waiting.${row.kind}.text`, {
      count: num(row.count),
      days: row.kind === "quotes" ? word(row.count ?? 0) : row.oldest ? since(row.oldest) : "",
      parent: row.parent,
      cohort: row.cohort,
    }),
    to: {
      requests: "/admin/requests",
      results: `/admin/exams?exam=${row.examId}`,
      no_questions: `/admin/exams/${row.examId}`,
      quotes: "/admin/motivation",
      certificates: "/admin/certificates",
      nothing_open: "/admin/releases",
    }[row.kind],
  })),
);

// Requests belong to a group; it becomes the chosen one.
function openWaiting(row: { to: string; cohortId?: string }) {
  if (row.cohortId) auth.choose(row.cohortId);
  return navigateTo(row.to);
}

function helpText(row: Overview["help"][number]) {
  if (row.kind === "failed") return t("admin.overview.failed", { exam: row.exam, subject: row.subject });
  const days = row.days ?? 0;
  return t("admin.overview.away", { time: days % 7 ? `${word(days)} ڕۆژ` : `${word(days / 7)} هەفتە` });
}

const top = computed(() => Math.max(1, ...(data.value?.weeks ?? []).map((week) => week.active)));
// Numbers stand over the highest, the lowest and the present week.
const marked = computed(() => {
  const weeks = data.value?.weeks ?? [];
  const values = weeks.filter((week) => week.finished).map((week) => week.active);
  const lowest = values.indexOf(Math.min(...values));
  return new Set([weeks.findIndex((week) => week.active === top.value), lowest, weeks.length - 1]);
});
</script>

<template>
  <div>
    <AdminHead :title="$t('admin.menu.overview')" :text="today" />
    <UiLoadError v-if="error" :error="error" @retry="refresh()" />
    <UiEmpty v-else-if="!auth.cohortId" icon="layers" :text="$t('admin.no_group_yet')">
      <UiButton v-if="auth.can('manager')" size="md" icon="plus" to="/admin/groups/new">
        {{ $t("admin.groups.new") }}
      </UiButton>
    </UiEmpty>
    <div v-else-if="loading || !data" class="space-y-6">
      <UiSkeleton
        v-for="height in ['h-[326px]', 'h-[372px]', 'h-[140px]']"
        :key="height"
        class="rounded-2xl"
        :class="height"
      />
    </div>
    <div v-else class="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_352px]">
      <section class="relative overflow-hidden rounded-[20px] px-[18px] py-4 text-white md:p-[26px] xl:col-span-2">
        <UiScene />
        <div class="relative flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 class="text-[21px] font-bold leading-[1.5] md:text-[24px]">
              {{
                data.nextDay
                  ? `${weekday(data.nextDay.day)}، ${monthDate(data.nextDay.day)}`
                  : $t("admin.overview.no_day")
              }}
            </h2>
            <p class="text-[15px] leading-6 text-on-deep">
              {{
                data.nextDay
                  ? $t("admin.overview.ready", {
                      ready: num(ready),
                      all: num(data.nextDay.lessons.length),
                      left:
                        daysUntil(data.nextDay.day) > 0
                          ? $t("admin.overview.left", { days: word(daysUntil(data.nextDay.day)) })
                          : $t("common.today"),
                    })
                  : $t("admin.overview.no_day_text")
              }}
            </p>
          </div>
          <UiButton variant="light" size="md" icon="calendar" to="/admin/releases" class="self-start">
            {{ $t("admin.overview.prepare") }}
          </UiButton>
        </div>
        <ul v-if="data.nextDay" class="relative mt-4 grid gap-2 md:mt-[22px] md:grid-cols-3 md:gap-3 xl:grid-cols-6">
          <li
            v-for="row in data.nextDay.lessons"
            :key="row.lessonId"
            class="flex items-center gap-4 rounded-xl glass-flat px-3.5 py-2 md:min-h-[196px] md:flex-col md:items-stretch md:gap-0 md:rounded-2xl md:pb-3 md:pt-4 md:max-xl:min-h-[170px]"
          >
            <p class="flex items-center justify-between text-[14px] font-semibold md:text-[22px] md:leading-8">
              {{ clock(row.startsAt) }}
              <span class="size-2.5 rounded-full bg-current max-md:hidden" :class="STATES[row.state]" />
            </p>
            <div class="min-w-0 flex-1 md:mt-1.5">
              <h3 class="text-[14px] font-semibold leading-[22px]">{{ row.subject }}</h3>
              <p class="text-[12.5px] leading-6 text-[#e6ecf2] max-md:leading-4">{{ row.lesson }}</p>
            </div>
            <p class="text-[12.5px] font-semibold leading-6" :class="STATES[row.state]">
              {{ $t(`admin.overview.state.${row.state}`) }}
            </p>
            <NuxtLink
              v-if="row.state !== 'ready'"
              :to="`/admin/releases?item=${row.itemId}&lesson=${row.lessonId}`"
              class="mt-1.5 grid h-[30px] place-items-center rounded-[9px] bg-cream text-[12.5px] font-semibold text-night-card max-md:hidden"
            >
              {{ $t(`admin.overview.fix.${row.state}`) }}
            </NuxtLink>
          </li>
        </ul>
      </section>

      <AdminCard id="waiting" :title="$t('admin.overview.waiting')" class="scroll-mt-24">
        <ul class="mt-2">
          <li
            v-for="row in waiting"
            :key="row.id"
            class="flex items-center gap-3.5 border-b border-line py-[15px] last:border-0"
          >
            <span class="grid size-10 shrink-0 place-items-center rounded-xl" :class="row.look">
              <Icon :name="`lucide:${row.icon}`" class="text-[20px]" />
            </span>
            <div class="min-w-0 flex-1">
              <h3 class="text-[15px] font-semibold leading-[22px]">{{ row.head }}</h3>
              <p class="text-[14px] leading-[22px] text-mut">{{ row.text }}</p>
            </div>
            <UiButton variant="plain" size="sm" class="max-md:!hidden" @click="openWaiting(row)">
              {{ $t(`admin.waiting.${row.kind}.do`) }}
            </UiButton>
            <button
              type="button"
              class="text-mut md:hidden"
              :aria-label="$t(`admin.waiting.${row.kind}.do`)"
              @click="openWaiting(row)"
            >
              <Icon name="lucide:chevron-left" class="!block text-[19px]" />
            </button>
          </li>
        </ul>
        <UiEmpty v-if="!waiting.length" icon="check" :text="$t('admin.overview.nothing')" />
      </AdminCard>
      <AdminCard :title="$t('admin.overview.help')">
        <template #side>
          <NuxtLink to="/admin/members?tab=help" class="text-[14px] font-semibold text-acc hover:underline">
            {{ $t("common.all") }}
          </NuxtLink>
        </template>
        <ul class="mt-2">
          <li v-for="row in data.help" :key="row.id">
            <NuxtLink
              :to="`/admin/members/${row.id}`"
              class="flex items-center gap-3 border-b border-line py-[14.500px]"
            >
              <UiAvatar soft :name="row.name" :size="38" />
              <span class="min-w-0 flex-1">
                <b class="block text-[15px] font-semibold leading-5">{{ row.name }}</b>
                <span class="block text-[12.5px] leading-5 text-mut">{{ helpText(row) }}</span>
              </span>
              <Icon name="lucide:chevron-left" class="text-[19px] text-mut" />
            </NuxtLink>
          </li>
        </ul>
        <UiEmpty v-if="!data.help.length" icon="users" :text="$t('admin.overview.no_help')" />
      </AdminCard>

      <div class="grid grid-cols-2 gap-3 md:gap-4 xl:col-span-2 xl:grid-cols-4">
        <AdminStat
          big
          :label="$t('admin.menu.members')"
          :value="num(data.numbers.members)"
          :text="$t('admin.overview.modes', { online: num(data.numbers.online), place: num(data.numbers.inPerson) })"
        />
        <AdminStat
          big
          :label="$t('admin.overview.active')"
          :value="num(data.numbers.active)"
          :text="
            $t('admin.overview.active_text', {
              part: percent(data.numbers.members ? (data.numbers.active * 100) / data.numbers.members : 0),
            })
          "
        />
        <AdminStat
          big
          :label="$t('admin.overview.progress')"
          :value="percent(data.numbers.progress)"
          :text="data.term ? $t('admin.in', { name: data.term.name }) : ''"
        />
        <AdminStat
          big
          :label="$t('admin.overview.passed')"
          :value="data.numbers.passRate === null ? '—' : percent(data.numbers.passRate)"
          :text="$t('admin.overview.passed_text')"
        />
      </div>

      <div class="grid items-start gap-4 md:gap-6 xl:col-span-2 xl:grid-cols-[minmax(0,1fr)_460px]">
        <AdminCard
          :title="$t('admin.overview.by_subject')"
          :text="$t('admin.overview.average', { count: num(data.numbers.members) })"
        >
          <ul class="mt-3">
            <li
              v-for="row in data.subjects"
              :key="row.id"
              class="flex min-h-[39px] items-center gap-3 text-[14px] leading-5"
            >
              <UiStar :size="15" :color="fieldColor(row.field)" />
              <span class="min-w-0 flex-1">{{ row.title }}</span>
              <UiProgressBar
                :value="row.progress"
                :label="row.title"
                class="w-24 shrink-0 md:w-64 md:max-xl:w-[300px]"
              />
              <b class="w-9 text-end font-semibold">{{ percent(row.progress) }}</b>
            </li>
          </ul>
          <UiEmpty v-if="!data.subjects.length" icon="book-open" :text="$t('admin.overview.no_term')" />
        </AdminCard>
        <AdminCard
          :title="$t('admin.overview.by_week')"
          :text="$t('admin.overview.of', { count: num(data.numbers.members) })"
        >
          <ol class="mt-6 flex h-[284px] items-stretch justify-between gap-1.5">
            <li
              v-for="(week, i) in data.weeks"
              :key="week.number"
              class="flex max-w-[30px] flex-1 flex-col items-center justify-end"
              :title="`${num(week.number)}: ${num(week.active)}`"
            >
              <b v-if="marked.has(i)" class="mb-0.5 text-[12.5px] font-semibold leading-6">{{ num(week.active) }}</b>
              <span
                class="w-6 max-w-full rounded-t-[4px]"
                :class="i === data.weeks.length - 1 ? 'bg-pri' : 'bg-soft'"
                :style="{ height: `${(week.active / top) * 85}%` }"
              />
              <span class="w-full border-t border-line text-center text-[12.5px] leading-6 text-mut">
                {{ num(week.number) }}
              </span>
            </li>
          </ol>
          <p class="mt-2 text-[14px] text-mut">
            {{ $t("admin.overview.week_note", { week: num(data.weeks.at(-1)?.number ?? 1) }) }}
          </p>
        </AdminCard>
      </div>
    </div>
  </div>
</template>
