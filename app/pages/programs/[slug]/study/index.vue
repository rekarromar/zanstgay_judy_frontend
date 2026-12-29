<script setup lang="ts">
import type { Motivation } from "~~/shared/types/study";

definePageMeta({ layout: "app", middleware: "user-auth" });
const { t } = useI18n();
useHead({ title: () => t("tabs.study") });

const { data, error, loading, refresh, base, slug } = useStudy();
const { data: motivation } = useLoad<Motivation>(`/programs/${slug}/motivation`);
const quote = computed(() => motivation.value?.today);

const terms = computed(() => termsOf(data.value?.nodes ?? []));
const term = computed(
  () =>
    terms.value.find((node) => node.state === "open" && !node.passed) ??
    terms.value.findLast((node) => node.state === "open") ??
    terms.value[0],
);
const stage = computed(() =>
  data.value?.nodes.find((node) => termsOf([node]).some((row) => row.id === term.value?.id)),
);
const subjects = computed(() => term.value?.items.filter((item) => item.type === "subject") ?? []);
const readings = computed(() => term.value?.items.filter((item) => item.type === "reading") ?? []);
// Up to five quizzes to take now; the plan has all of them.
const quizzes = computed(() => {
  const rows = quizzesOf(base, subjects.value);
  const ready = rows.filter((row) => ["open", "running"].includes(row.quiz.state));
  return (ready.length ? ready : rows).slice(0, 5);
});
const books = computed(() => terms.value[0]?.items.filter((item) => item.bookId).length ?? 0);
const now = useNow({ interval: 15000 });
const liveSchedule = computed(() =>
  (data.value?.schedule ?? []).filter(
    (row) => (row.endsAt ? Date.parse(row.endsAt) : Date.parse(row.startsAt) + 3_600_000) > now.value.getTime(),
  ),
);
const quiz = computed(() => data.value?.nextQuiz ?? null);
const quizFirst = computed(() => !!quiz.value && (!data.value?.next || !data.value.next.position));
const next = computed(() => {
  const row = data.value?.next;
  if (!row || quizFirst.value || (row.isLive && !liveSchedule.value.some((entry) => entry.lessonId === row.id)))
    return null;
  return row;
});
const scheduled = computed(() => liveSchedule.value.filter((row) => row.lessonId !== next.value?.id));
const resume = computed(() =>
  next.value && next.value.position > 0 && next.value.position < next.value.durationSeconds
    ? duration(next.value.position)
    : "",
);
const quizLink = computed(() => (quiz.value ? rowLink(base, quiz.value.itemId, quiz.value) : undefined));
const upcoming = computed(() => (next.value?.isLive && next.value.startsAt ? next.value.startsAt : null));
const lessonLink = (row: { itemId: string; lessonId?: string; id?: string }) =>
  `${base}/items/${row.itemId}/lessons/${row.lessonId ?? row.id}`;

// The first day of the group, while it is still to come.
const firstDay = computed(() => {
  const day = data.value?.cohort?.startsAt;
  return day && new Date(day) > new Date() ? day : null;
});

// The banner: a welcome until the first part opens, then the next lesson.
const banner = computed(() => {
  if (!data.value?.started)
    return {
      title: t("study.welcome"),
      text: firstDay.value
        ? t("study.first_day", {
            day: weekday(firstDay.value),
            date: monthDate(firstDay.value),
            time: clockLong(firstDay.value),
          })
        : t("study.first_soon"),
    };
  if (quizFirst.value && quiz.value) return { title: quiz.value.title, text: quiz.value.subject };
  if (!next.value) return { title: t("study.nothing_open"), text: t("study.nothing_open_text") };
  return {
    title: next.value.title,
    text: t("study.next_line", { subject: next.value.subject, number: num(next.value.number) }),
  };
});

// The two glass boxes: days and hour of a live lesson, else its number and length.
const tiles = computed(() => {
  if (!next.value) return [];
  if (!upcoming.value)
    return [
      { value: num(next.value.number), label: t("study.lesson") },
      { value: num(next.value.minutes), label: t("study.minute") },
    ];
  const days = daysUntil(upcoming.value);
  return [
    {
      value: days > 0 ? num(days) : t("common.today"),
      label: days > 0 ? t("study.days_left") : t("study.lesson_day"),
      word: days <= 0,
    },
    { value: clock(upcoming.value), label: `${weekday(upcoming.value)}، ${shortDate(upcoming.value)}` },
  ];
});

// The page changes when a lesson opens, so refresh when the learner comes back.
useEventListener(import.meta.client ? document : null, "visibilitychange", () => !document.hidden && refresh());
</script>

<template>
  <div class="wrap">
    <UiLoadError v-if="error && !data" :error="error" @retry="refresh()" />
    <div v-else-if="loading || !data" aria-busy="true">
      <UiSkeleton class="h-[270px] !rounded-[20px]" />
      <div class="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px] 2xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-10">
        <div>
          <UiSkeleton class="h-[34px] w-[300px] max-w-full" />
          <div class="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
            <UiCard v-for="i in 9" :key="i" flush class="flex flex-col items-center px-4 py-[22px]">
              <UiArch class="w-[74px]" />
              <UiSkeleton class="mt-3 h-3.5 w-3/4" />
              <UiSkeleton class="mt-3 h-3 w-1/2" />
            </UiCard>
          </div>
        </div>
        <UiCard class="h-fit">
          <UiSkeleton class="h-6 w-[170px]" />
          <div v-for="i in 5" :key="i" class="mt-4 flex gap-3">
            <UiSkeleton class="h-4 w-12" />
            <UiSkeleton class="h-4 flex-1" />
          </div>
        </UiCard>
      </div>
    </div>

    <template v-else>
      <section class="relative overflow-hidden rounded-2xl p-6 text-white md:rounded-[20px] md:p-11">
        <UiScene />
        <div class="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div class="min-w-0">
            <p class="inline-flex h-[34px] items-center gap-2 rounded-full glass-flat px-3.5 text-[15px] font-semibold">
              <UiStar :size="13" halo />
              {{ $t(quizFirst ? "study.quiz" : resume ? "study.continue" : next ? "study.next" : "study.done") }}
            </p>
            <h1 class="mt-3 text-h1 font-bold [overflow-wrap:anywhere]">{{ banner.title }}</h1>
            <p class="mt-2.5 text-lead text-on-deep">
              {{ banner.text }}
            </p>
            <div class="mt-5 flex flex-wrap gap-3 md:mt-[21px]">
              <UiButton v-if="quizFirst && quiz" variant="light" icon="clipboard-check" :to="quizLink">
                {{ t(quiz.state === "running" ? "watching.resumeQuiz" : "study.go_quiz") }}
              </UiButton>
              <UiButton v-else-if="next" variant="light" :icon="upcoming ? 'video' : 'play'" :to="lessonLink(next)">
                {{
                  resume ? t("study.resume", { time: resume }) : t(upcoming ? "watching.liveDetails" : "study.enter")
                }}
              </UiButton>
              <UiButton v-else variant="light" :to="`${base}/plan`">{{ $t("study.see_plan") }}</UiButton>
            </div>
          </div>
          <div v-if="tiles.length" class="grid shrink-0 grid-cols-2 gap-3 md:gap-4">
            <div
              v-for="tile in tiles"
              :key="tile.label"
              class="flex h-[94px] flex-col items-center justify-center rounded-[20px] glass-flat md:h-[150px] md:w-[130px] xl:size-[168px]"
            >
              <b
                class="font-semibold leading-tight"
                :class="tile.word ? 'text-[26px] md:text-[32px]' : 'text-[34px] md:text-[46px]'"
              >
                {{ tile.value }}
              </b>
              <span class="mt-1 text-[15px] text-[#e6ecf2] md:mt-2">{{ tile.label }}</span>
            </div>
          </div>
        </div>
      </section>

      <div
        v-if="scheduled.length || (quiz && !quizFirst)"
        class="mt-4 grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(310px,1fr))]"
      >
        <NuxtLink
          v-if="quiz && !quizFirst"
          :to="quizLink"
          class="flex items-center gap-3 rounded-2xl glass-card p-4 text-[15px] hover:bg-wash"
        >
          <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-wash text-acc">
            <Icon name="lucide:clipboard-check" class="text-[22px]" />
          </span>
          <span class="min-w-0 flex-1">
            <b class="block text-acc">{{ t(quiz.state === "running" ? "watching.resumeQuiz" : "study.go_quiz") }}</b>
            {{ quiz.subject }} · {{ quiz.title }}
          </span>
          <Icon name="lucide:chevron-left" />
        </NuxtLink>
        <NuxtLink
          v-for="row in scheduled"
          :key="row.lessonId"
          :to="lessonLink(row)"
          class="flex items-center gap-3 rounded-2xl glass-card p-4 text-[15px] hover:bg-wash"
        >
          <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-goldbg text-gold">
            <Icon name="lucide:video" class="text-[22px]" />
          </span>
          <span class="min-w-0 flex-1">
            <b class="block text-gold">
              {{
                Date.parse(row.startsAt) <= now.getTime()
                  ? t("access.liveNow")
                  : t("watching.nextLive", { day: monthDate(row.startsAt), time: clockLong(row.startsAt) })
              }}
            </b>
            {{ row.subject }} · {{ row.lesson }}
          </span>
          <Icon name="lucide:chevron-left" />
        </NuxtLink>
      </div>

      <StudyStats v-if="stage" :stage="stage" class="mt-5 md:mt-8" />

      <div
        class="mt-5 grid gap-6 md:mt-8 xl:grid-cols-[minmax(0,1fr)_380px] 2xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-10"
      >
        <section>
          <div class="mb-4 flex items-center justify-between gap-4 md:mb-5">
            <div>
              <h2 class="text-h2 font-bold">{{ $t("section.subject") }}</h2>
              <p class="text-body text-mut">{{ $t("study.subjects_of", { term: term?.name }) }}</p>
            </div>
            <NuxtLink :to="`${base}/plan`" class="shrink-0 text-body font-semibold text-acc hover:underline">
              {{ $t("study.all_plan") }}
            </NuxtLink>
          </div>
          <StudySubjects :subjects="subjects" :base="base" />
          <template v-if="quizzes.length">
            <h2 class="mt-8 text-h2 font-bold md:mt-10">{{ $t("study.quizzes") }}</h2>
            <p class="mb-4 text-body text-mut md:mb-5">{{ $t("study.quizzes_of", { term: term?.name }) }}</p>
            <StudyQuizzes :quizzes="quizzes" :empty="$t('study.no_term_quizzes')" />
          </template>
          <template v-if="readings.length">
            <h2 class="mt-8 text-h2 font-bold md:mt-10">{{ $t("section.reading") }}</h2>
            <p class="mb-4 text-body text-mut md:mb-5">{{ $t("study.books_of", { term: term?.name }) }}</p>
            <StudyBooks :books="readings" :base="base" />
          </template>
        </section>
        <aside class="space-y-6">
          <NuxtLink
            v-if="data.bookExam"
            :to="
              data.bookExam.state === 'open'
                ? `${base}/exams/${data.bookExam.examId}`
                : `${base}/items/${data.bookExam.itemId}`
            "
            class="block rounded-2xl glass-card-sand p-5 md:rounded-[20px] md:px-7"
          >
            <h2 class="flex items-center gap-3 text-body font-semibold">
              <Icon name="lucide:file-text" class="text-[24px] text-gold" />
              {{ $t("study.book_exam") }}
            </h2>
            <p class="mt-1.5 text-[15px] leading-[26px]">
              {{
                data.bookExam.pagesLeft
                  ? $t("study.pages_left", { book: data.bookExam.title, pages: num(data.bookExam.pagesLeft) })
                  : $t("study.exam_ready", { book: data.bookExam.title })
              }}
            </p>
          </NuxtLink>
          <AttendanceMyCard />
          <StudyPath :stages="data.nodes" :to="`${base}/plan`" />
          <UiCard v-if="!data.started">
            <h2 class="text-h3 font-bold">{{ $t("study.before") }}</h2>
            <NuxtLink
              v-for="row in [
                { icon: 'user', key: 'profile', to: '/account' },
                { icon: 'download', key: 'books', to: `${base}/plan` },
                { icon: 'bell', key: 'push', to: '/account#notifications' },
              ]"
              :key="row.key"
              :to="row.to"
              class="group flex items-start gap-3.5 border-b border-line py-3.5 last:border-0 last:pb-0"
            >
              <Icon :name="`lucide:${row.icon}`" class="mt-1 shrink-0 text-[22px] text-acc" />
              <span>
                <b class="block text-body font-semibold leading-[27px] group-hover:underline">
                  {{ $t(`study.before_${row.key}`) }}
                </b>
                <span class="block text-[15px] leading-6 text-mut">
                  {{ $t(`study.before_${row.key}_text`, { count: num(books) }) }}
                </span>
              </span>
            </NuxtLink>
          </UiCard>
          <UiCard v-if="quote" tone="wash">
            <p class="flex items-center gap-2 text-[15px] font-semibold text-acc">
              <Icon name="lucide:sun" class="text-[20px]" />
              {{ $t("motivation.today") }}
            </p>
            <UiQuote :quote="quote" class="mt-3.5" />
            <NuxtLink
              :to="`/programs/${slug}/motivation`"
              class="mt-1.5 inline-block text-[15px] font-semibold text-acc hover:underline"
            >
              {{ $t("study.see_motivation") }}
            </NuxtLink>
          </UiCard>
        </aside>
      </div>
    </template>
  </div>
</template>
