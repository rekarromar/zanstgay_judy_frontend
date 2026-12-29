import type { Lesson } from "~~/shared/types/study";

interface WatchPoint {
  position: number;
  time: number;
}
interface Progress {
  completed: boolean;
  watchedPercent: number;
}

// Only one request may update the position at a time. If a save fails we keep
// the newest point in this tab. The server alone decides how much was watched.
export function useLessonProgress(
  path: string,
  lesson: Ref<Lesson | null | undefined>,
  onFinish: () => Promise<unknown>,
) {
  const api = useApi();
  const state = ref<"idle" | "saving" | "saved" | "failed">("idle");
  let pending: WatchPoint | null = null;
  let sending = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let attempts = 0;
  let active = true;
  const keyOf = (row: Lesson) => `lesson-position:${row.enrollmentId}:${row.id}`;
  function cached(row: Lesson): WatchPoint | null {
    try {
      const value = JSON.parse(sessionStorage.getItem(keyOf(row)) ?? "null");
      if (value && Number.isFinite(value.time) && Number.isFinite(value.position)) return value;
    } catch {
      /* Private browsing can disable storage. */
    }
    return null;
  }
  function remember(row: Lesson, value: WatchPoint | null) {
    try {
      if (value) sessionStorage.setItem(keyOf(row), JSON.stringify(value));
      else sessionStorage.removeItem(keyOf(row));
    } catch {
      /* The in-memory retry still works. */
    }
  }
  function beat(position: number) {
    const row = lesson.value;
    if (!row || row.readOnly || row.isLive || !row.videoId || !Number.isFinite(position)) return;
    pending = { position: Math.min(row.durationSeconds, Math.max(0, Math.round(position))), time: Date.now() };
    remember(row, pending);
    if (!timer) void retry();
  }
  async function retry() {
    clearTimeout(timer);
    timer = undefined;
    const row = lesson.value;
    if (!active || sending || !pending || !row || row.readOnly || row.isLive) return;
    const point = pending;
    sending = true;
    if (state.value !== "failed") state.value = "saving";
    try {
      const value = await api.post<Progress>(path + "/heartbeat", { position: point.position });
      if (cached(row)?.time === point.time && pending === point) remember(row, null);
      if (pending === point) pending = null;
      attempts = 0;
      state.value = "saved";
      const finished = value.completed && !row.completed;
      row.position = point.position;
      row.completed ||= value.completed;
      row.watchedPercent = row.completed ? 100 : value.watchedPercent;
      if (finished && active) void onFinish();
    } catch (error) {
      state.value = "failed";
      const status = apiStatus(error);
      if (active && (!status || status >= 500 || status === 429))
        timer = setTimeout(retry, Math.min(30000, 3000 * 2 ** attempts++));
    } finally {
      sending = false;
      if (pending && active && state.value === "saved") void retry();
    }
  }
  // Reopen this lesson in the same tab after losing the connection.
  watch(
    lesson,
    (row) => {
      if (!import.meta.client || !row || row.readOnly || !row.videoId || sending) return;
      const saved = cached(row);
      if (!saved) return;
      if (
        saved.time < Date.now() - 86_400_000 ||
        (row.lastBeatAt && saved.time <= Date.parse(row.lastBeatAt)) ||
        saved.position > row.durationSeconds ||
        saved.position < 0
      ) {
        remember(row, null);
        return;
      }
      row.position = saved.position;
      pending = saved;
      void retry();
    },
    { immediate: true },
  );
  useEventListener(import.meta.client ? window : null, "online", retry);
  onUnmounted(() => {
    active = false;
    clearTimeout(timer);
  });
  return { beat, retry, state };
}
