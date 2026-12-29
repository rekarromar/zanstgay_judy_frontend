// The mark of the chosen tab: it slides to the button that is pressed or selected.
export function useTabMarker(bar: Ref<HTMLElement | null>, chosen: () => unknown) {
  const place = ref<{ left: string; width: string } | null>(null);
  const moving = ref(false);

  function measure() {
    const tab = bar.value?.querySelector<HTMLElement>('[aria-selected="true"], [aria-pressed="true"]');
    if (!tab?.offsetWidth) return void (place.value = null);
    const next = { left: `${tab.offsetLeft}px`, width: `${tab.offsetWidth}px` };
    if (next.left !== place.value?.left || next.width !== place.value.width) place.value = next;
  }

  // It moves only after a choice, not when the page opens or changes its size.
  watch(chosen, () => (moving.value = true), { flush: "sync" });
  useResizeObserver(bar, () => {
    moving.value = false;
    measure();
  });
  onMounted(() => {
    measure();
    document.fonts.ready.then(measure);
  });
  onUpdated(measure);

  return {
    place,
    markerClass: computed(() => moving.value && "transition-[left,width] duration-300 ease-out"),
  };
}
