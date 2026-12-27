// Page to open after signing in. Kept in a cookie through sign up and email verification.
export function useNext() {
  const route = useRoute();
  const saved = useCookie<string | null>("judi_next", { maxAge: 86_400, sameSite: "lax", path: "/" });
  const safe = (value: unknown) => (typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : null);
  const next = computed(() => safe(route.query.next) ?? safe(saved.value));

  // Same page with the address kept.
  const link = (path: string) => ({ path, query: next.value ? { next: next.value } : {} });

  // Remember the address for a later visit.
  const keep = () => (saved.value = next.value);

  // Open the saved page, else the study page or the join page.
  const go = async () => {
    const program = useProgramStore();
    const target = next.value;
    saved.value = null;
    if (target) return navigateTo(target);
    await program.load(true);
    return navigateTo(program.home);
  };
  return { next, link, keep, go };
}
