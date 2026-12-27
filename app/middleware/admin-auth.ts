// Pages of the staff panel. `definePageMeta({ role })` asks for a higher role.
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return;
  const auth = useAdminAuthStore();
  await auth.hydrate();
  if (!auth.staff) return navigateTo({ path: "/admin/login", query: { next: to.fullPath } });
  if (to.meta.role && !auth.can(to.meta.role)) return navigateTo("/admin");
});
