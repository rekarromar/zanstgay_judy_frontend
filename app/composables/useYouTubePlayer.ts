import type { Ref } from "vue";

// Minimal typing for the bits of the YouTube IFrame API we use.
interface YTPlayer {
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
  loadVideoById(opts: { videoId: string; startSeconds?: number }): void;
  destroy(): void;
}

interface YTNamespace {
  Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer;
  PlayerState: { ENDED: 0; PLAYING: 1; PAUSED: 2; BUFFERING: 3; CUED: 5 };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;

// Load the YouTube iframe API (once).
function loadApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise<YTNamespace>((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      const script = document.createElement("script");
      const fail = () => {
        clearTimeout(timeout);
        apiPromise = null;
        script.remove();
        window.onYouTubeIframeAPIReady = prev;
        reject(new Error("YouTube unavailable"));
      };
      const timeout = setTimeout(fail, 8000);
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeout);
        prev?.();
        resolve(window.YT!);
      };
      script.onerror = fail;
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    });
  }
  return apiPromise;
}

// Video runtime (s) via a hidden muted player, for admin lesson editors. 0 if it can't load.
export async function detectYouTubeDuration(videoId: string, timeoutMs = 10_000): Promise<number> {
  if (!import.meta.client || !videoId) return 0;
  const YT = await loadApi().catch(() => null);
  if (!YT) return 0;
  return new Promise((resolve) => {
    const host = document.createElement("div");
    host.style.cssText = "position:fixed;width:1px;height:1px;left:-9999px;top:0;opacity:0;pointer-events:none";
    document.body.appendChild(host);
    const target = document.createElement("div");
    host.appendChild(target);
    let done = false;
    let poll: ReturnType<typeof setInterval> | null = null;
    let player: YTPlayer | null = null;
    const finish = (seconds: number) => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      if (poll) clearInterval(poll);
      try {
        player?.destroy();
      } catch {
        /* gone */
      }
      host.remove();
      resolve(Math.round(seconds));
    };
    const timeout = setTimeout(() => finish(0), timeoutMs);
    player = new YT.Player(target, {
      videoId,
      width: "1",
      height: "1",
      playerVars: { mute: 1, controls: 0, playsinline: 1 },
      events: {
        onReady: (e: { target: YTPlayer & { mute(): void } }) => {
          if (done) return;
          const now = e.target.getDuration();
          if (now > 0) return finish(now);
          e.target.mute();
          e.target.playVideo();
          poll = setInterval(() => {
            const d = e.target.getDuration();
            if (d > 0) {
              e.target.pauseVideo();
              finish(d);
            }
          }, 300);
        },
        onError: () => finish(0),
      },
    });
  });
}

export type PlayerStatus = "idle" | "playing" | "paused" | "ended" | "buffering";

// YouTube player in `el` with reactive `status` / `currentTime` / `duration`; changing `videoId` reuses the player.
export function useYouTubePlayer(
  el: Ref<HTMLElement | null>,
  videoId: Ref<string | null | undefined>,
  opts: {
    startAt?: () => number;
    onEnded?: () => void;
    onStatus?: (s: PlayerStatus) => void;
    playerVars?: Record<string, unknown>;
  } = {},
) {
  const status = ref<PlayerStatus>("idle");
  const currentTime = ref(0);
  const duration = ref(0);
  const ready = ref(false);
  const failed = ref(false);
  let player: YTPlayer | null = null;
  let ticker: ReturnType<typeof setInterval> | null = null;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let generation = 0;

  function setStatus(s: PlayerStatus) {
    status.value = s;
    opts.onStatus?.(s);
  }

  function sample() {
    if (!player) return;
    try {
      currentTime.value = player.getCurrentTime() || 0;
      const d = player.getDuration() || 0;
      if (d > 0) duration.value = d;
    } catch {
      /* player mid-teardown */
    }
  }

  async function mount() {
    if (!import.meta.client || !el.value || !videoId.value) return;
    const YT = await loadApi().catch(() => null);
    if (!YT) {
      failed.value = true;
      return;
    }
    if (!el.value || !videoId.value) return;
    const current = ++generation;
    const first = videoId.value;
    timeout = setTimeout(() => {
      if (!ready.value && current === generation) failed.value = true;
    }, 12000);
    const host = document.createElement("div");
    el.value.innerHTML = "";
    el.value.appendChild(host);
    player = new YT.Player(host, {
      videoId: first,
      width: "100%",
      height: "100%",
      playerVars: {
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
        ...opts.playerVars,
        start: Math.floor(opts.startAt?.() ?? 0),
      },
      events: {
        onReady: () => {
          if (current !== generation) return;
          clearTimeout(timeout);
          failed.value = false;
          ready.value = true;
          // Another video was chosen while the player was loading.
          if (videoId.value && videoId.value !== first) player?.loadVideoById({ videoId: videoId.value });
          sample();
        },
        onError: () => {
          if (current !== generation) return;
          clearTimeout(timeout);
          failed.value = true;
          setStatus("idle");
        },
        onStateChange: (e: { data: number }) => {
          if (current !== generation) return;
          sample();
          if (e.data === YT.PlayerState.PLAYING) setStatus("playing");
          else if (e.data === YT.PlayerState.PAUSED) setStatus("paused");
          else if (e.data === YT.PlayerState.BUFFERING) setStatus("buffering");
          else if (e.data === YT.PlayerState.ENDED) {
            setStatus("ended");
            opts.onEnded?.();
          }
        },
      },
    });
    ticker = setInterval(sample, 1000);
  }

  function seek(seconds: number) {
    if (!player) return;
    player.seekTo(Math.max(0, seconds), true);
    player.playVideo();
  }
  function play() {
    player?.playVideo();
  }
  function pause() {
    player?.pauseVideo();
  }

  let mounting = false;
  async function ensureMounted() {
    if (player || mounting) return;
    mounting = true;
    try {
      await mount();
    } catch {
      failed.value = true;
    } finally {
      mounting = false;
    }
  }

  watch(videoId, (id, prev) => {
    if (!id || id === prev) return;
    failed.value = false;
    if (player && ready.value) {
      duration.value = 0;
      currentTime.value = 0;
      setStatus("idle");
      player.loadVideoById({ videoId: id, startSeconds: Math.floor(opts.startAt?.() ?? 0) });
    } else {
      void nextTick(ensureMounted);
    }
  });
  // The container can render later than the page (e.g. after the enrollment check resolves).
  watch(el, (node) => {
    if (node && !player) void ensureMounted();
  });

  onMounted(() => {
    void ensureMounted();
  });
  function destroy() {
    generation++;
    clearTimeout(timeout);
    if (ticker) clearInterval(ticker);
    try {
      player?.destroy();
    } catch {
      /* already gone */
    }
    player = null;
  }
  onBeforeUnmount(destroy);
  function retry() {
    destroy();
    failed.value = false;
    ready.value = false;
    status.value = "idle";
    void ensureMounted();
  }

  function currentPosition() {
    sample();
    return currentTime.value;
  }

  return { status, currentTime, duration, ready, failed, retry, seek, play, pause, sample, currentPosition };
}
