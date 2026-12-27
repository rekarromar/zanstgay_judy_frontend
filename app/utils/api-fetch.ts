import type { ApiResponse } from "~~/shared/types/api";

type Realm = "user" | "admin";
type Options = NonNullable<Parameters<typeof $fetch>[1]>;

const BASE = "/api/v1";
const refreshes: Partial<Record<Realm, Promise<boolean>>> = {};
const tokens: Partial<Record<Realm, Promise<string>>> = {};

// Session a path belongs to.
function realmOf(path: string): Realm {
  return path.startsWith("/admin/") ? "admin" : "user";
}

// HTTP status of an error.
export function apiStatus(error: unknown): number | undefined {
  const e = error as { response?: { status?: number }; statusCode?: number };
  return e?.response?.status ?? e?.statusCode;
}

// Error code of the backend, such as `cohort_full`.
export function apiCode(error: unknown): string {
  return (error as { data?: { code?: string } })?.data?.code ?? "unknown";
}

// Extra data the backend sent with an error.
export function apiDetails<T = Record<string, unknown>>(error: unknown): T | null {
  return ((error as { data?: { errors?: Array<{ details?: T }> } })?.data?.errors?.[0]?.details ?? null) as T | null;
}

// The CSRF token belongs to the session cookie, so it is asked for before each write.
function csrfToken(realm: Realm): Promise<string> {
  tokens[realm] ??= $fetch<ApiResponse<{ csrfToken: string }>>(
    `${BASE}${realm === "admin" ? "/admin" : ""}/auth/csrf`,
    {
      credentials: "include",
      cache: "no-store",
      headers: { "X-CSRF-Request": "1" },
    },
  )
    .then((res) => res.data.csrfToken)
    .finally(() => delete tokens[realm]);
  return tokens[realm]!;
}

// One request with cookies and CSRF; tries again once when the token was old.
async function send<T>(path: string, options: Options, again = true): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers as HeadersInit | undefined);
  if (String(options.method ?? "GET").toUpperCase() !== "GET")
    headers.set("X-CSRF-Token", await csrfToken(realmOf(path)));
  try {
    return (await $fetch<ApiResponse<T>>(`${BASE}${path}`, {
      ...options,
      credentials: "include",
      headers,
      retry: 0,
    })) as ApiResponse<T>;
  } catch (error) {
    if (again && apiCode(error) === "EBADCSRFTOKEN") return send<T>(path, options, false);
    throw error;
  }
}

// Renew the session, one request at a time. False means signed out.
export function refreshSession(realm: Realm): Promise<boolean> {
  refreshes[realm] ??= send(`${realm === "admin" ? "/admin" : ""}/auth/refresh`, { method: "POST" })
    .then(() => true)
    .catch((error) => {
      if (apiStatus(error) === 401) return false;
      throw error;
    })
    .finally(() => delete refreshes[realm]);
  return refreshes[realm]!;
}

// Call the backend. An expired session is renewed once, then the call is repeated.
export async function apiFetch<T>(path: string, options: Options = {}): Promise<ApiResponse<T>> {
  try {
    return await send<T>(path, options);
  } catch (error) {
    const signingIn = /^\/(admin\/)?auth\//.test(path) && !path.endsWith("/me");
    if (apiStatus(error) !== 401 || signingIn || import.meta.server) throw error;
    if (!(await refreshSession(realmOf(path)))) throw error;
    return send<T>(path, options);
  }
}
