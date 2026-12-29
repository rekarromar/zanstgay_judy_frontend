// Seconds until a link stops. Counts from the answer of the server, so a wrong clock on the device does not matter.
export function useCountdown(seconds: () => number | undefined) {
  const now = useNow({ interval: 1000 });
  const end = ref(0);
  watch(seconds, (value) => (end.value = Date.now() + (value ?? 0) * 1000), { immediate: true });
  return computed(() => Math.max(0, Math.ceil((end.value - now.value.getTime()) / 1000)));
}
