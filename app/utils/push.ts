import { apiFetch } from "~/utils/api-fetch";

export const PUSH_DEVICE = "judi-push-device";

// Stop notifications on this browser, so the next person who signs in here does not get them.
export async function disconnectPush() {
  if (!("serviceWorker" in navigator)) return;
  const id = localStorage.getItem(PUSH_DEVICE);
  localStorage.removeItem(PUSH_DEVICE);
  const worker = await navigator.serviceWorker.getRegistration("/").catch(() => undefined);
  const current = await worker?.pushManager?.getSubscription().catch(() => null);
  await current?.unsubscribe().catch(() => false);
  if (id) await apiFetch(`/me/push-devices/${id}`, { method: "DELETE" }).catch(() => null);
}
