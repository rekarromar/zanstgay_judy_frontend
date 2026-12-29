<script setup lang="ts">
import type { Item, Lesson } from "~~/shared/types/study";

definePageMeta({ layout: "app", middleware: "user-auth", key: (route) => route.fullPath });
const route = useRoute();
const { t } = useI18n();
const api = useApi();
const slug = String(route.params.slug);
const itemId = String(route.params.itemId);
const lessonId = String(route.params.lessonId);
const base = `/programs/${slug}/study`;
const itemLink = `${base}/items/${itemId}`;
const path = `/programs/${slug}/items/${itemId}/lessons/${lessonId}`;
const { data: lesson, error, loading, refresh } = useLoad<Lesson>(path);
interface Blocker {
  reason: "quiz" | "previous" | "recording" | "release" | "archived";
  id?: string;
  title?: string;
  state?: string;
  attemptId?: string | null;
}
const closed = computed(() =>
  ["part_not_opened", "part_locked"].includes(apiCode(error.value))
    ? {
        code: apiCode(error.value),
        ...apiDetails<{ number?: number; title?: string; blocker?: Blocker; back?: { id: string; number: number } }>(
          error.value,
        ),
      }
    : null,
);
const blocker = computed(() => closed.value?.blocker);
const blockedMessage = computed(() => {
  const why = blocker.value;
  if (!why || (why.reason === "previous" && !why.title))
    return t(closed.value?.code === "part_locked" ? "study.lesson_locked_text" : "study.lesson_closed_text");
  if (why.reason === "quiz" && ["waiting", "failed", "closed", "not_opened"].includes(why.state ?? ""))
    return t(`watching.quiz_${why.state}`, { name: why.title });
  return t(`watching.${why.reason}`, { name: why.title });
});
const action = computed(() => {
  const why = blocker.value;
  if (why?.reason === "quiz" && why.id) {
    if (why.state === "running" && why.attemptId)
      return { to: `/attempts/${why.attemptId}`, label: t("watching.resumeQuiz") };
    if (why.attemptId) return { to: `/attempts/${why.attemptId}/result`, label: t("watching.result") };
    if (why.state === "open") return { to: `${base}/exams/${why.id}`, label: t("study.go_quiz") };
  }
  if (why?.reason === "previous")
    return { to: why.id ? `${base}/plan?part=${why.id}` : `${base}/plan`, label: why.title ?? t("study.see_plan") };
  const back = closed.value?.back;
  return back
    ? { to: `${itemLink}/lessons/${back.id}`, label: t("study.back_lesson", { number: num(back.number) }) }
    : { to: itemLink, label: t("study.back_subject") };
});
// The outline stays on the screen while the next lesson loads.
const { data: fresh, refresh: refreshItem } = useLoad<Item>(`/programs/${slug}/items/${itemId}`);
const user = useUserAuthStore();
const saved = useState<Item | null>(`outline-${user.user?.id}-${itemId}`, () => null);
watch(fresh, (value) => value && (saved.value = value), { immediate: true });
const item = computed(() => fresh.value ?? saved.value);
const outlineOpen = ref(false);
const wide = useMediaQuery("(min-width:1280px)", { ssrWidth: 1440 });
useHead({ title: () => lesson.value?.title ?? closed.value?.title });

const { run, busy } = useAction();
const now = useNow({ interval: 5000 });
const live = computed(() => lesson.value?.live);
const phase = computed(() => {
  if (!live.value?.startsAt) return "now";
  const start = Date.parse(live.value.startsAt);
  const end = live.value.endsAt ? Date.parse(live.value.endsAt) : start + 3_600_000;
  return now.value.getTime() < start ? "before" : now.value.getTime() < end ? "now" : "after";
});
const files = computed(() => lesson.value?.files ?? []);

const { beat, retry, state: saveState } = useLessonProgress(path, lesson, refreshItem);
useEventListener(import.meta.client ? document : null, "visibilitychange", () => {
  if (!document.hidden && (live.value || closed.value)) void refresh();
});

// Mark the lesson as watched, without stopping the video.
async function complete() {
  if (!(await run(() => api.post(`${path}/complete`)))) return;
  if (lesson.value) Object.assign(lesson.value, { completed: true, watchedPercent: 100 });
  await refreshItem();
}
</script>

<template>
  <div class="wrap flex flex-col">
    <UiBack :to="itemLink">{{ lesson?.subject.title ?? item?.title ?? $t("study.subject") }}</UiBack>
    <UiLoadError v-if="error && !closed && !lesson" :error="error" @retry="refresh()" />
    <div v-else class="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-x-8">
      <div v-if="loading" class="space-y-6">
        <UiSkeleton class="aspect-[740/428] !rounded-2xl" />
        <UiSkeleton class="h-12 w-2/3" />
        <UiSkeleton class="h-5 w-full" />
      </div>
      <UiCard v-else-if="closed" class="flex min-h-[464px] flex-col items-center justify-center text-center">
        <UiArchBadge :icon="closed.code === 'part_locked' ? 'lock' : 'clock'" />
        <h1 class="mt-4 text-h2 font-bold">
          {{ $t(closed.code === "part_locked" ? "study.lesson_locked" : "study.lesson_closed") }}
        </h1>
        <p class="mt-1 text-lead text-mut">
          {{ closed.number ? `${$t("study.lesson_number", { number: num(closed.number) })}، ${closed.title}. ` : ""
          }}{{ blockedMessage }}
        </p>
        <UiButton :to="action.to" class="mt-4">{{ action.label }}</UiButton>
        <UiButton
          v-if="closed.code === 'part_not_opened'"
          size="md"
          variant="plain"
          class="mt-3"
          icon="refresh-cw"
          @click="refresh()"
        >
          {{ t("watching.check") }}
        </UiButton>
      </UiCard>

      <div v-else-if="lesson" class="min-w-0 space-y-5">
        <template v-if="live">
          <section
            class="relative flex min-h-[471px] flex-col items-center justify-center overflow-hidden rounded-[20px] px-5 py-12 text-center text-white"
          >
            <UiScene />
            <div class="relative flex flex-col items-center">
              <p class="flex h-9 items-center gap-2.5 rounded-full glass-flat px-4 text-[15px] font-semibold">
                <span class="size-[9px] rounded-full bg-[#e8ae98]" />
                {{
                  phase === "before"
                    ? $t("study.live_before", {
                        day: weekday(live.startsAt!),
                        date: shortDate(live.startsAt!),
                        time: clockLong(live.startsAt!),
                      })
                    : $t(phase === "now" ? "study.live_now" : "study.live_after")
                }}
              </p>
              <span class="mt-4 grid size-24 place-items-center rounded-full glass-flat">
                <Icon name="lucide:video" class="text-[44px]" />
              </span>
              <h1 class="mt-4 text-h1 font-bold">{{ lesson.title }}</h1>
              <p class="mt-2 text-lead text-on-deep">
                {{
                  phase === "after"
                    ? $t("study.live_after_text")
                    : live.startsAt && live.endsAt
                      ? $t(phase === "now" ? "study.live_now_text" : "study.live_before_text", {
                          from: clockLong(live.startsAt),
                          to: clockLong(live.endsAt),
                        })
                      : lesson.description
                }}
              </p>
              <UiButton
                v-if="phase === 'after' && !lesson.completed && !lesson.readOnly"
                variant="light"
                icon="check"
                class="mt-4"
                :loading="busy"
                @click="complete"
              >
                {{ $t("study.live_done") }}
              </UiButton>
              <UiButton
                v-else-if="live.url && phase !== 'after'"
                variant="light"
                icon="video"
                class="mt-4"
                :href="live.url"
              >
                {{ $t("study.live_join") }}
              </UiButton>
              <p v-else-if="!live.url && phase !== 'after'" class="mt-3 text-on-deep">{{ t("watching.liveLink") }}</p>
            </div>
          </section>
          <p class="flex items-start gap-3 rounded-xl bg-wash px-[18px] py-4 text-body">
            <Icon name="lucide:circle-alert" class="mt-1 shrink-0 text-[22px] text-acc" />
            {{ $t("study.live_note") }}
          </p>
        </template>
        <template v-else>
          <section class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 text-[14px] text-mut">
              <span>
                {{
                  t("study.lesson_of", { number: num(lesson.number), total: num(item?.lessonsTotal ?? lesson.number) })
                }}
                · {{ lesson.sectionTitle }}
              </span>
              <span v-if="lesson.durationSeconds" class="inline-flex items-center gap-1">
                <Icon name="lucide:clock" />
                {{ duration(lesson.durationSeconds) }}
              </span>
            </div>
            <h1 class="text-h2 font-bold [overflow-wrap:anywhere]">{{ lesson.title }}</h1>
            <StudyPlayer v-if="lesson.videoId" :lesson="lesson" @beat="beat" />
            <p v-else class="rounded-xl bg-wash p-4 text-body">{{ t("study.no_video") }}</p>
          </section>
          <div v-if="lesson.videoId" class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <b class="text-body font-semibold" :class="lesson.completed && 'text-green'">
                {{
                  lesson.completed
                    ? t("study.watched_all")
                    : t("study.watched", { percent: percent(lesson.watchedPercent) })
                }}
              </b>
              <span v-if="lesson.readOnly" class="text-[14px] text-mut">{{ t("watching.readOnly") }}</span>
              <span
                v-else-if="saveState === 'saved' || saveState === 'saving'"
                class="inline-flex items-center gap-1.5 text-[14px] text-mut"
              >
                <Icon :name="saveState === 'saved' ? 'lucide:cloud-check' : 'lucide:cloud-upload'" />
                {{ t(`study.note_${saveState}`) }}
              </span>
            </div>
            <UiProgressBar :value="lesson.completed ? 100 : lesson.watchedPercent" :label="lesson.title" />
            <div
              v-if="saveState === 'failed'"
              role="alert"
              class="flex flex-wrap items-center gap-3 rounded-xl bg-goldbg p-3 text-[15px] text-gold"
            >
              <span class="min-w-[160px] flex-1">{{ t("watching.saveFailed") }}</span>
              <UiButton size="md" variant="plain" icon="refresh-cw" @click="retry">{{ t("common.retry") }}</UiButton>
            </div>
            <div v-if="!lesson.completed && !lesson.readOnly" class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-[15px] text-mut">
                {{ t("study.watch_rule", { percent: percent(lesson.requiredPercent) }) }}
              </p>
              <UiButton size="md" variant="plain" icon="check" :loading="busy" @click="complete">
                {{ t("study.mark_watched") }}
              </UiButton>
            </div>
          </div>
        </template>
        <StudyLessonNav
          v-if="item?.sections"
          :item="item"
          :base="base"
          :lesson-id="lessonId"
          :completed="lesson.completed"
        />
        <button
          v-if="!wide && item?.sections"
          type="button"
          :aria-expanded="outlineOpen"
          aria-controls="mobile-outline"
          class="flex min-h-12 w-full items-center gap-2 rounded-xl bg-wash px-4 text-[15px] font-semibold text-acc"
          @click="outlineOpen = !outlineOpen"
        >
          <Icon name="lucide:list-video" class="text-[20px]" />
          {{ t("study.outline") }}
          <span class="ms-auto">{{ num(item.lessonsDone) }} / {{ num(item.lessonsTotal) }}</span>
          <Icon :name="outlineOpen ? 'lucide:chevron-up' : 'lucide:chevron-down'" />
        </button>
        <div v-if="!wide && item?.sections" v-show="outlineOpen" id="mobile-outline">
          <StudyOutline v-if="outlineOpen" :item="item" :base="base" :lesson-id="lessonId" />
        </div>
        <p v-if="lesson.description && !live" class="whitespace-pre-line text-body [overflow-wrap:anywhere]">
          {{ lesson.description }}
        </p>
        <StudyFiles v-if="files.length" :files="files" />
        <StudyNotes v-if="!live" :lesson-id="lesson.id" :note="lesson.note" />
      </div>
      <aside v-if="wide || closed" class="xl:sticky xl:top-[108px] xl:col-start-2 xl:row-start-1">
        <StudyOutline v-if="item?.sections" :item="item" :base="base" :lesson-id="lessonId" />
        <UiSkeleton v-else-if="!error" class="h-[420px] !rounded-[20px]" />
      </aside>
    </div>
  </div>
</template>
