import { apiFetch } from "~/utils/api-fetch";

// Calls to NestJS; each method returns the data of the answer.
export function useApi() {
  const write =
    (method: "POST" | "PUT" | "PATCH" | "DELETE") =>
    async <T = unknown>(path: string, body?: unknown, headers?: Record<string, string>) =>
      (
        await apiFetch<T>(path, {
          method,
          body: (body ?? (method === "DELETE" ? undefined : {})) as Record<string, unknown>,
          headers,
        })
      ).data;

  return {
    get: async <T>(path: string, headers?: Record<string, string>) => (await apiFetch<T>(path, { headers })).data,
    page: <T>(path: string) => apiFetch<T>(path),
    post: write("POST"),
    put: write("PUT"),
    patch: write("PATCH"),
    delete: write("DELETE"),
  };
}

// Load data for a page. The key changes with the path, so the page reloads with it.
export function useLoad<T>(path: MaybeRefOrGetter<string | null>) {
  const api = useApi();
  const result = useAsyncData<T | null>(
    () => `load:${toValue(path)}`,
    async () => {
      const url = toValue(path);
      return url ? await api.get<T>(url) : null;
    },
    { lazy: import.meta.client, deep: true },
  );
  return { ...result, loading: computed(() => result.status.value === "pending" && !result.data.value) };
}
