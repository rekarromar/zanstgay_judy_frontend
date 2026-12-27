// Blocks of a long page rise softly when the visitor scrolls to them.
export function useReveal(selector: string) {
  let watcher: IntersectionObserver | undefined;

  onMounted(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const delays = new Map<Element, number>();
    for (const block of document.querySelectorAll(selector)) {
      // The cards of a list come one after another.
      const cards = block.matches("ol, .grid:not(.glass-card)") ? [...block.children] : [block];
      cards.forEach((card, i) => delays.set(card, Math.min(i, 5) * 90));
    }
    watcher = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting, boundingClientRect } of entries) {
          if (!isIntersecting && boundingClientRect.top >= 0) continue;
          watcher?.unobserve(target);
          target.classList.remove("reveal-wait");
          target.animate([{ opacity: 0, transform: "translateY(28px)" }, {}], {
            duration: 800,
            delay: delays.get(target),
            easing: "cubic-bezier(.2,.8,.2,1)",
            fill: "backwards",
          });
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    // What is already on the screen stays as it is.
    for (const card of delays.keys()) {
      if (card.getBoundingClientRect().top < innerHeight) continue;
      card.classList.add("reveal-wait");
      watcher.observe(card);
    }
  });
  onBeforeUnmount(() => watcher?.disconnect());
}
