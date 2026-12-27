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
const closed = computed(() =>
  ["part_not_opened", "part_locked"].includes(apiCode(error.value))
    ? {
        code: apiCode(error.value),
        ...apiDetails<{ number?: number; title?: string; back?: { id: string; number: number } }>(error.value),
      }
    : null,
);
// The outline stays on the screen while the next lesson loads.
const { data: fresh, refresh: refreshItem } = useLoad<Item>(`/programs/${slug}/items/${itemId}`);
const saved = useState<Item | null>(`outline-${itemId}`, () => null);
watch(fresh, (value) => value && (saved.value = value), { immediate: true });
const item = computed(() => fresh.value ?? saved.value);
const nameOf = useSectionName();
const place = computed(
  () => item.value?.sections?.findIndex((part) => part.rows.some((row) => row.id === lessonId)) ?? -1,
);
const section = computed(() => item.value?.sections?.[place.value]);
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

// Save the place in the video; the server decides when the lesson is complete.
async function beat(position: number) {
  const result = await api
    .post<{ watchedPercent: number; completed: boolean }>(`${path}/heartbeat`, { position: Math.max(0, position) })
    .catch(() => null);
  if (!result || !lesson.value) return;
  const finished = result.completed && !lesson.value.completed;
  Object.assign(lesson.value, {
    watchedPercent: result.completed ? 100 : result.watchedPercent,
    completed: result.completed,
  });
  // The next lesson may open now.
  if (finished) await refreshItem();
}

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
    <div
      v-else
      class="grid grid-cols-[minmax(0,1fr)] items-start gap-7 xl:grid-cols-[minmax(0,1fr)_380px] xl:grid-rows-[auto_1fr] xl:gap-x-8"
    >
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
          }}{{ $t(closed.code === "part_locked" ? "study.lesson_locked_text" : "study.lesson_closed_text") }}
        </p>
        <UiButton :to="closed.back ? `${itemLink}/lessons/${closed.back.id}` : itemLink" class="mt-4">
          {{ closed.back ? $t("study.back_lesson", { number: num(closed.back.number) }) : $t("study.back_subject") }}
        </UiButton>
      </UiCard>

      <div v-else-if="lesson && live" class="space-y-6">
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
                      time: clock(live.startsAt!),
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
                        from: clock(live.startsAt),
                        to: clock(live.endsAt),
                      })
                    : lesson.description
              }}
            </p>
            <UiButton
              v-if="phase === 'after' && !lesson.completed"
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
          </div>
        </section>
        <p class="flex items-start gap-3 rounded-xl bg-wash px-[18px] py-4 text-body">
          <Icon name="lucide:circle-alert" class="mt-1 shrink-0 text-[22px] text-acc" />
          {{ $t("study.live_note") }}
        </p>
      </div>

      <div v-else-if="lesson">
        <StudySteps
          v-if="section"
          class="mb-5"
          :section="section"
          :name="nameOf(section, place + 1)"
          :lesson-id="lessonId"
        />
        <p class="text-body text-mut">
          {{ $t("study.lesson_of", { number: num(lesson.number), total: num(item?.lessonsTotal ?? lesson.number) }) }}
        </p>
        <h1 class="text-h2 font-bold [overflow-wrap:anywhere] md:text-h1">{{ lesson.title }}</h1>
        <p v-if="lesson.description" class="mt-2 text-lead">{{ lesson.description }}</p>
      </div>

      <aside class="max-xl:order-last xl:sticky xl:top-[108px] xl:col-start-2 xl:row-span-2 xl:row-start-1">
        <StudyOutline v-if="item?.sections" :item="item" :base="base" :lesson-id="lessonId" />
        <UiSkeleton v-else class="h-[420px] !rounded-[20px]" />
      </aside>
      <ol v-if="lesson" class="xl:col-start-1">
        <StudyStep v-if="!live" :number="1" :done="lesson.completed">
          <UiCard>
            <h2 class="text-h3 font-bold">{{ $t("study.step_watch") }}</h2>
            <StudyPlayer v-if="lesson.videoId" class="mt-4" :lesson="lesson" @beat="beat" />
            <p v-else class="mt-3 rounded-xl bg-wash px-5 py-4 text-body">{{ $t("study.no_video") }}</p>
            <template v-if="lesson.videoId">
              <p class="mt-4 text-body font-semibold">
                {{
                  lesson.completed
                    ? $t("study.watched_all")
                    : $t("study.watched", { percent: percent(lesson.watchedPercent) })
                }}
              </p>
              <UiProgressBar
                :value="lesson.completed ? 100 : lesson.watchedPercent"
                class="my-2"
                :label="lesson.title"
              />
              <div v-if="!lesson.completed" class="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p class="text-[15px] text-mut">
                  {{ $t("study.watch_rule", { percent: percent(lesson.requiredPercent) }) }}
                </p>
                <UiButton icon="check" class="max-md:w-full" :loading="busy" @click="complete">
                  {{ $t("study.mark_watched") }}
                </UiButton>
              </div>
            </template>
          </UiCard>
        </StudyStep>
        <StudyStep v-if="files.length" :number="live ? 1 : 2">
          <StudyFiles :files="files" />
        </StudyStep>
        <StudyStep v-if="!live" :number="files.length ? 3 : 2">
          <StudyNotes :lesson-id="lesson.id" :note="lesson.note" />
        </StudyStep>
        <StudyStep v-if="item?.sections" last :number="(files.length ? 2 : 1) + (live ? 0 : 2)">
          <UiCard>
            <h2 class="mb-4 text-h3 font-bold">{{ $t("study.next_step") }}</h2>
            <StudyLessonNav :item="item" :base="base" :lesson-id="lessonId" :completed="lesson.completed" />
          </UiCard>
        </StudyStep>
      </ol>
    </div>
  </div>
</template>
