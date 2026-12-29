const approved = new WeakSet<object>();

// Keep context changes, browser navigation and the close button consistent.
export const usePendingEdits = () => useState<number>("pending-edits", () => 0);

export function useUnsaved(dirty: MaybeRefOrGetter<boolean>) {
  const pending = usePendingEdits();
  const { t } = useI18n();
  const confirmDiscard = () => !toValue(dirty) || window.confirm(t("desk.discard"));
  watch(
    () => toValue(dirty),
    (value, _, cleanup) => {
      if (!import.meta.client || !value) return;
      pending.value++;
      const warn = (event: BeforeUnloadEvent) => {
        event.preventDefault();
        event.returnValue = true;
      };
      window.addEventListener("beforeunload", warn);
      cleanup(() => {
        pending.value--;
        window.removeEventListener("beforeunload", warn);
      });
    },
    { immediate: true, flush: "sync" },
  );
  const guard = (to: object) => {
    if (!toValue(dirty) || approved.has(to)) return true;
    if (!confirmDiscard()) return false;
    approved.add(to);
    return true;
  };
  onBeforeRouteLeave(guard);
  onBeforeRouteUpdate((to, from) => to.fullPath.split("#")[0] === from.fullPath.split("#")[0] || guard(to));
  return confirmDiscard;
}

// All dialog exits, including Escape and clicking outside, use the same guard.
// Successful saves close the underlying model directly.
export function useGuardedDialog(open: Ref<boolean>, changed: () => boolean, busy?: Ref<boolean>) {
  const discard = useUnsaved(() => open.value && changed());
  return computed({
    get: () => open.value,
    set: (value: boolean) => {
      if (value || (!busy?.value && discard())) open.value = value;
    },
  });
}
