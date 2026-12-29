// The content below a tab bar fades in softly. A bar alone in its card moves the content after the card.
export function fadeBelow(bar: HTMLElement | null | undefined) {
  if (!bar || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let last: Element = bar;
  while (!last.nextElementSibling && last.parentElement && last.parentElement.tagName !== "MAIN") {
    last = last.parentElement;
  }
  for (let row = last.nextElementSibling; row; row = row.nextElementSibling) {
    row.animate(
      [
        { opacity: 0, transform: "translateY(10px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 320, easing: "cubic-bezier(.2, .8, .2, 1)" },
    );
  }
}
