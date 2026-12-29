<script setup lang="ts">
import type { Motivation } from "~~/shared/types/study";

definePageMeta({ layout: false, middleware: "user-auth" });
const route = useRoute();
const router = useRouter();
const base = `/programs/${route.params.slug}/motivation`;
const api = useApi();
const share = useShare();
const { data, error, refresh } = useLoad<Motivation>(base);
const list = computed(() => (data.value?.items ?? []).filter((row) => row.kind === "short"));
const index = ref(0);
const started = ref(false);
const host = ref<HTMLElement | null>(null);
const short = computed(() => list.value[index.value] ?? null);
useHead({ title: () => short.value?.title });
watch(
  list,
  (rows) =>
    (index.value = Math.max(
      0,
      rows.findIndex((row) => row.id === route.params.postId),
    )),
  { immediate: true },
);

const {
  status,
  currentTime,
  duration: length,
  ready,
  play,
  pause,
} = useYouTubePlayer(
  host,
  computed(() => (started.value ? short.value?.videoId : null)),
  { playerVars: { controls: 0, fs: 0, disablekb: 1 }, onEnded: () => go(1) },
);
const total = computed(() => length.value || short.value?.durationSeconds || 0);
const playing = computed(() => status.value === "playing" || status.value === "buffering");
watch(ready, (value) => value && play());
// The picture stays until the reel moves. If the browser does not let it start, the play button comes.
const moving = ref(false);
const slow = ref(false);
watch(status, (value) => value === "playing" && (moving.value = true));
watch(
  [short, started],
  (_new, _old, cleanup) => {
    moving.value = slow.value = false;
    const timer = setTimeout(() => (slow.value = true), 5000);
    cleanup(() => clearTimeout(timer));
  },
  { flush: "sync" },
);
const coming = computed(() => started.value && !moving.value && !slow.value && status.value !== "paused");
// Coming from the page, a tap was already given, so it plays at once.
onMounted(() => (started.value = !!router.options.history.state.back));
// Bars at the top show at most ten shorts around this one.
const first = computed(() => Math.min(Math.max(0, index.value - 4), Math.max(0, list.value.length - 10)));

// Mark it as seen and keep its own address.
watch(
  short,
  (row) => {
    if (!row || !import.meta.client) return;
    window.history.replaceState(window.history.state, "", `${base}/shorts/${row.id}`);
    if (!row.seen)
      void api
        .post(`${base}/${row.id}/seen`)
        .then(() => (row.seen = true))
        .catch(() => null);
  },
  { immediate: true },
);

// The reel that is left stops, and the next one plays by itself.
function go(step: number) {
  const next = index.value + step;
  if (!list.value[next]) return;
  pause();
  index.value = next;
  started.value = true;
}
const toggle = () => (!started.value ? (started.value = true) : playing.value ? pause() : play());
const close = () => (router.options.history.state.back ? router.back() : navigateTo(base));

// Keys on a computer, a swipe on a phone.
useEventListener("keydown", (event: KeyboardEvent) => {
  if (event.key === "Escape") void close();
  if (event.key === "ArrowLeft" || event.key === "ArrowDown") go(1);
  if (event.key === "ArrowRight" || event.key === "ArrowUp") go(-1);
});
const frame = ref<HTMLElement | null>(null);
useSwipe(frame, {
  onSwipeEnd: (_event, direction) =>
    direction === "up" || direction === "right" ? go(1) : direction === "down" || direction === "left" ? go(-1) : null,
});
</script>

<template>
  <div class="dark fixed inset-0 grid place-items-center overflow-hidden bg-[#131c27] text-white">
    <UiScene tone="deep" />
    <UiLoadError v-if="error" class="relative" :error="error" @retry="refresh()" />
    <div
      v-else
      ref="frame"
      class="relative size-full overflow-hidden md:h-[min(860px,calc(100dvh-60px))] md:w-[min(480px,60vw)] md:rounded-[26px]"
    >
      <UiScene tone="short" />
      <div v-show="started" ref="host" class="absolute inset-0 [&>iframe]:size-full" />
      <Transition leave-active-class="transition-opacity duration-500" leave-to-class="opacity-0">
        <UiVideoCover
          v-if="short && !moving"
          :key="short.id"
          reel
          plain
          :video-id="short.videoId"
          class="!absolute inset-0 size-full !rounded-none"
        />
      </Transition>
      <button
        type="button"
        class="absolute inset-0 grid place-items-center"
        :aria-label="$t(playing ? 'motivation.pause' : 'study.play')"
        @click="toggle"
      >
        <Icon v-if="coming" name="lucide:loader-circle" class="animate-spin text-[44px] text-white/85" />
        <span v-else-if="!playing" class="grid size-24 place-items-center rounded-full glass-dark">
          <Icon name="lucide:play" class="text-[40px]" />
        </span>
      </button>
      <div class="pointer-events-none absolute inset-x-6 top-[22px] flex gap-2">
        <span
          v-for="(row, i) in list.slice(first, first + 10)"
          :key="row.id"
          class="h-1 flex-1 rounded-full"
          :class="i + first <= index ? 'bg-[#f8f7f4]' : 'bg-[#7c94ae]'"
        />
      </div>
      <div v-if="short" class="absolute inset-x-3.5 bottom-3.5 rounded-[22px] glass-dark px-6 pb-4 pt-5">
        <h1 class="text-[21px] font-bold leading-[1.6] md:text-[26px]">{{ short.title }}</h1>
        <div class="mt-3 h-[5px] rounded-full bg-[#6c86a3]">
          <div
            class="h-full rounded-full bg-star"
            :style="{ width: `${total ? Math.min(100, (currentTime / total) * 100) : 0}%` }"
          />
        </div>
        <p class="mt-2 flex justify-between text-[15px] text-[#e6ecf2]">
          <span>{{ duration(currentTime) }}</span>
          <span>{{ duration(total) }}</span>
        </p>
        <div class="mt-2 flex items-center justify-between">
          <p class="text-[15px] font-semibold">
            {{ list[index + 1] ? $t("motivation.then", { title: list[index + 1]!.title }) : $t("motivation.last") }}
          </p>
          <button
            type="button"
            :aria-label="$t('common.share')"
            @click="share(short.title, `${base}/shorts/${short.id}`)"
          >
            <Icon name="lucide:share-2" class="text-[24px]" />
          </button>
        </div>
      </div>
    </div>
    <button
      type="button"
      class="absolute start-auto left-5 top-[42px] grid size-11 place-items-center rounded-full glass-dark md:left-auto md:right-[140px] md:top-10 md:size-14 max-xl:md:right-6"
      :aria-label="$t('common.close')"
      @click="close"
    >
      <Icon name="lucide:x" class="text-[20px] md:text-[26px]" />
    </button>
    <button
      v-if="index > 0"
      type="button"
      class="absolute hidden size-14 place-items-center rounded-full glass-dark md:right-[calc(50%-min(240px,30vw)-180px)] md:grid max-xl:md:right-6"
      :aria-label="$t('exam.previous')"
      @click="go(-1)"
    >
      <Icon name="lucide:chevron-right" class="text-[26px]" />
    </button>
    <button
      v-if="index < list.length - 1"
      type="button"
      class="absolute hidden size-14 place-items-center rounded-full glass-dark md:left-[calc(50%-min(240px,30vw)-180px)] md:grid max-xl:md:left-6"
      :aria-label="$t('exam.next')"
      @click="go(1)"
    >
      <Icon name="lucide:chevron-left" class="text-[26px]" />
    </button>
    <UiToasts />
  </div>
</template>
