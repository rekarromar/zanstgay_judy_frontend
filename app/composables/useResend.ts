// Countdown before an email may be sent again.
export function useResend(seconds = 45) {
  const left = ref(0);
  const { pause, resume } = useIntervalFn(
    () => {
      left.value = Math.max(0, left.value - 1);
      if (!left.value) pause();
    },
    1000,
    { immediate: false },
  );
  const start = () => {
    left.value = seconds;
    resume();
  };
  return { left, start };
}
