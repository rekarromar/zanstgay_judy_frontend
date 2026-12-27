import type { RouterConfig } from "nuxt/schema";
import type { RouteLocationNormalized } from "vue-router";
import { START_LOCATION } from "vue-router";

// Links to a part of the page scroll softly. Back returns to the old place, also when the data comes late.

// Longest a Back restore keeps correcting the position.
const RESTORE_MAX_MS = 5000;

// How long the page height must stay unchanged (with nothing loading) before the restore stops.
const SETTLED_MS = 350;

// Extra offset a hash target asks for (its scroll-margin-top plus the page's scroll-padding-top).
function hashMarginTop(selector: string): number {
  try {
    const el = document.querySelector(selector);
    if (el) {
      return (
        (Number.parseFloat(getComputedStyle(el).scrollMarginTop) || 0) +
        (Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0)
      );
    }
  } catch {
    /* not a valid selector */
  }
  return 0;
}

// Where a new page starts: its hash target, else the top.
function freshPosition(to: RouteLocationNormalized) {
  return to.hash ? { el: to.hash, top: hashMarginTop(to.hash) } : { left: 0, top: 0 };
}

// Scroll to the saved place and keep it there while the page fills in; stops on any reader input.
function restore(pos: { left: number; top: number }, isLoading: () => boolean) {
  const html = document.documentElement;
  const anchor = html.style.overflowAnchor;
  // Browser scroll anchoring would follow content growing above the place; we hold the place ourselves.
  html.style.overflowAnchor = "none";

  const inputs = ["wheel", "touchstart", "keydown", "mousedown"] as const;
  let stopped = false;
  const stop = () => {
    stopped = true;
  };
  for (const e of inputs) window.addEventListener(e, stop, { passive: true });

  const started = performance.now();
  let height = -1;
  let stillSince = started;

  const finish = () => {
    for (const e of inputs) window.removeEventListener(e, stop);
    html.style.overflowAnchor = anchor;
  };

  const tick = () => {
    if (stopped) return finish();
    const now = performance.now();
    if (html.scrollHeight !== height || isLoading()) {
      height = html.scrollHeight;
      stillSince = now;
    }
    if (Math.abs(window.scrollY - pos.top) > 1) window.scrollTo({ left: pos.left, top: pos.top, behavior: "instant" });
    const settled = now - stillSince > SETTLED_MS && Math.abs(window.scrollY - pos.top) <= 1;
    if (settled || now - started > RESTORE_MAX_MS) return finish();
    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

export default <RouterConfig>{
  scrollBehavior(to, from, savedPosition) {
    const nuxtApp = useNuxtApp();
    const router = useRouter();

    // Same page: leave the scroll alone unless a hash asks.
    if (to.path.replace(/\/$/, "") === from.path.replace(/\/$/, "")) {
      if (from.hash && !to.hash) return savedPosition ?? { left: 0, top: 0 };
      if (to.hash) return { el: to.hash, top: hashMarginTop(to.hash), behavior: "smooth" };
      return false;
    }

    const scrollToTop = typeof to.meta.scrollToTop === "function" ? to.meta.scrollToTop(to, from) : to.meta.scrollToTop;
    if (scrollToTop === false) return false;
    if (from === START_LOCATION) return savedPosition ?? freshPosition(to);

    return new Promise((resolve) => {
      const go = () =>
        requestAnimationFrame(() => {
          if (router.currentRoute.value.fullPath !== to.fullPath) return resolve(false);
          if (!savedPosition) return resolve(freshPosition(to));
          // Back / Forward: we scroll ourselves, and keep at it until the page has settled.
          resolve(false);
          restore(savedPosition as { left: number; top: number }, () => !!document.querySelector(".skeleton"));
        });

      nuxtApp.hooks.hookOnce("page:loading:end", () => {
        const transition = (nuxtApp as unknown as { "~transitionPromise"?: Promise<void> })["~transitionPromise"];
        if (transition) transition.then(go);
        else go();
      });
    });
  },
};
