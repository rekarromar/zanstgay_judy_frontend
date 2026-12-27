// Pages of a signed-in learner.
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return;
  const auth = useUserAuthStore();
  await auth.hydrate();
  if (!auth.isLoggedIn) return navigateTo({ path: "/login", query: { next: to.fullPath } });
});
