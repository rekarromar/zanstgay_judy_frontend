import type { PlanLesson } from "~~/shared/types/admin";

export function recordingForm(row?: PlanLesson | null) {
  return {
    title: row?.title ?? "",
    video: row?.videoId ? `https://youtu.be/${row.videoId}` : "",
    minutes: row?.durationSeconds ? Math.max(1, Math.round(row.durationSeconds / 60)) : (null as number | null),
    description: row?.description ?? "",
    measuredId: row?.videoId ?? (null as string | null),
    length: row?.durationSeconds ?? 0,
    reading: false,
  };
}
export type RecordingForm = ReturnType<typeof recordingForm>;

export function recordingBody(form: RecordingForm) {
  const videoId = youtubeId(form.video);
  const exact = form.measuredId === videoId ? form.length : 0;
  const seconds = exact && Math.max(1, Math.round(exact / 60)) === form.minutes ? exact : (form.minutes ?? 0) * 60;
  return {
    title: form.title.trim(),
    videoId,
    durationSeconds: videoId ? seconds : 0,
    description: form.description.trim(),
  };
}

export function videoProblem(form: RecordingForm) {
  if (!form.video.trim()) return "";
  if (!youtubeId(form.video)) return "admin.bad_video";
  if (!form.reading && !form.minutes) return "admin.lessons.need_minutes";
  return "";
}

export function recorded(videoId?: string | null, durationSeconds?: number) {
  return !!videoId && !!youtubeId(videoId) && !!durationSeconds;
}
