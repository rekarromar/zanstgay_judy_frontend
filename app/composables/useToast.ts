interface Toast {
  id: number;
  text: string;
  kind: "ok" | "error";
}

let next = 1;

// Short messages at the bottom of the screen.
export function useToast() {
  const toasts = useState<Toast[]>("toasts", () => []);
  const errorText = useErrorText();
  const add = (text: string, kind: Toast["kind"]) => {
    const id = next++;
    toasts.value = [...toasts.value, { id, text, kind }];
    setTimeout(() => (toasts.value = toasts.value.filter((toast) => toast.id !== id)), 5000);
  };
  return {
    toasts,
    ok: (text: string) => add(text, "ok"),
    fail: (error: unknown) => add(typeof error === "string" ? error : errorText(error), "error"),
  };
}
