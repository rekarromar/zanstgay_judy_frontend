type Role = "teacher" | "manager" | "owner";
interface MenuItem {
  key: string;
  to: string;
  icon: string;
  role: Role;
}

const GROUPS: Array<{ key: string; items: MenuItem[] }> = [
  {
    key: "home",
    items: [{ key: "overview", to: "/admin", icon: "layout-grid", role: "teacher" }],
  },
  {
    key: "program",
    items: [
      { key: "programs", to: "/admin/programs", icon: "graduation-cap", role: "manager" },
      { key: "plan", to: "/admin/plan", icon: "book-open", role: "manager" },
      { key: "lessons", to: "/admin/lessons", icon: "play", role: "manager" },
      { key: "releases", to: "/admin/releases", icon: "calendar", role: "teacher" },
      { key: "books", to: "/admin/books", icon: "book", role: "manager" },
    ],
  },
  {
    key: "students",
    items: [
      { key: "groups", to: "/admin/groups", icon: "layers", role: "manager" },
      { key: "requests", to: "/admin/requests", icon: "mail", role: "manager" },
      { key: "members", to: "/admin/members", icon: "users", role: "teacher" },
      { key: "attendance", to: "/admin/attendance", icon: "calendar-check", role: "teacher" },
    ],
  },
  {
    key: "assessment",
    items: [
      { key: "questions", to: "/admin/questions", icon: "file-text", role: "manager" },
      { key: "exams", to: "/admin/exams", icon: "clipboard-check", role: "manager" },
      { key: "certificates", to: "/admin/certificates", icon: "award", role: "manager" },
    ],
  },
  {
    key: "settings",
    items: [
      { key: "teachers", to: "/admin/teachers", icon: "user", role: "manager" },
      { key: "motivation", to: "/admin/motivation", icon: "sun", role: "manager" },
      { key: "page", to: "/admin/page", icon: "globe", role: "manager" },
      { key: "staff", to: "/admin/staff", icon: "shield-check", role: "owner" },
    ],
  },
];
// Pages that are not in the menu, and the item they belong to.
const INSIDE: Record<string, string> = { templates: "certificates", "add-subject": "plan" };

// Parts of the staff panel this person can use, with the numbers beside them.
export function useAdminMenu() {
  const auth = useAdminAuthStore();
  const route = useRoute();
  const counts = computed<Record<string, number>>(() => ({
    requests: auth.requests,
    exams: auth.cohort?.results ?? 0,
  }));
  const groups = computed(() =>
    GROUPS.map((group) => ({
      ...group,
      items: group.items
        .filter((item) => auth.can(item.role))
        .map((item) => ({ ...item, count: counts.value[item.key] ?? 0 })),
    })).filter((group) => group.items.length),
  );
  const active = computed(() => {
    const part = route.path.split("/")[2] ?? "overview";
    return INSIDE[part] ?? part;
  });
  return { groups, active };
}
