// Run a write with a busy flag and an error message. Returns null when it failed.
export function useAction() {
  const busy = ref(false);
  const toast = useToast();
  const run = async <T>(work: () => Promise<T>, done?: string): Promise<T | null> => {
    if (busy.value) return null;
    busy.value = true;
    try {
      const result = await work();
      if (done) toast.ok(done);
      return result ?? (true as T);
    } catch (error) {
      toast.fail(error);
      return null;
    } finally {
      busy.value = false;
    }
  };
  return { busy, run };
}
