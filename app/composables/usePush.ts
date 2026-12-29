import type { PushState } from "~~/shared/types/api";

// Choices kept on this device: the learner turned it off, or closed the reminder.
const OFF = "judi-push-off";
const LATER = "judi-push-later";

const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

// The key as bytes, as the browser wants it.
function keyBytes(key: string) {
  const text = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(text, (letter) => letter.charCodeAt(0));
}

// Notifications of the browser on this device.
export function usePush() {
  const api = useApi();
  const { t } = useI18n();
  const state = useState<PushState>("push-state", () => "loading");
  const later = useState("push-later", () => true);

  // Connect this browser to the signed-in learner. False when the server has no keys.
  async function connect() {
    const { key } = await api.get<{ key: string | null }>("/me/push-key");
    if (!key) return false;
    await navigator.serviceWorker.register("/sw.js");
    const worker = await navigator.serviceWorker.ready;
    const bytes = keyBytes(key);
    let current = await worker.pushManager.getSubscription();
    // Made with an older key: make a new one.
    const used = new Uint8Array(current?.options.applicationServerKey ?? new ArrayBuffer(0));
    if (current && used.join() !== bytes.join()) {
      await current.unsubscribe();
      current = null;
    }
    current ??= await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
    const device = await api.post<{ id: string }>("/me/push-devices", {
      token: JSON.stringify(current),
      platform: "web",
    });
    localStorage.setItem(PUSH_DEVICE, device.id);
    return true;
  }

  // Runs on each visit, so a device that was turned on stays on.
  async function check() {
    later.value = !!localStorage.getItem(LATER);
    if (!supported()) return (state.value = "unsupported");
    if (Notification.permission === "denied") return (state.value = "blocked");
    if (Notification.permission === "default" || localStorage.getItem(OFF)) return (state.value = "off");
    return (state.value = (await connect().catch(() => false)) ? "on" : "off");
  }

  // Ask the browser, then connect. Call it from a click.
  async function enable() {
    const answer = await Notification.requestPermission();
    if (answer !== "granted") {
      state.value = answer === "denied" ? "blocked" : "off";
      return false;
    }
    if (!(await connect().catch(() => false))) throw t("push.failed");
    localStorage.removeItem(OFF);
    state.value = "on";
    return true;
  }

  async function disable() {
    localStorage.setItem(OFF, "1");
    await disconnectPush();
    state.value = "off";
  }

  function hide() {
    localStorage.setItem(LATER, "1");
    later.value = true;
  }

  return { state, later, check, enable, disable, hide };
}
