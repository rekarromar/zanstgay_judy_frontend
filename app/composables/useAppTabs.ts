// The four parts of the learner's side, and which one is open.
export function useAppTabs() {
  const program = useProgramStore();
  const route = useRoute();
  const tabs = computed(() => [
    { key: "study", icon: "book-open", to: `${program.base}/study` },
    { key: "plan", icon: "layout-grid", to: `${program.base}/study/plan` },
    { key: "motivation", icon: "sun", to: `${program.base}/motivation` },
    { key: "certificates", icon: "award", to: "/certificates" },
  ]);
  const active = computed(() => {
    const path = route.path;
    if (path.startsWith("/certificates")) return "certificates";
    if (path.includes("/motivation")) return "motivation";
    if (/\/study\/(?!completed).+|^\/attempts/.test(path)) return "plan";
    return /\/(study|join)/.test(path) ? "study" : "";
  });
  return { tabs, active };
}
