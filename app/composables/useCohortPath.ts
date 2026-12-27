// Address of a call about the chosen group: useCohortPath("/progress") → /admin/cohorts/<id>/progress.
export function useCohortPath(path: string) {
  const auth = useAdminAuthStore();
  return () => (auth.cohortId ? `/admin/cohorts/${auth.cohortId}${path}` : null);
}
