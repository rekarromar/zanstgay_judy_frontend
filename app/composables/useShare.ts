// Share a text and a page of this site; without a share window the link is copied.
export function useShare() {
  const { t } = useI18n();
  const toast = useToast();
  return async (text: string, path: string) => {
    const url = new URL(path, location.origin).href;
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text}\n${url}`);
      toast.ok(t("common.copied"));
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.fail(t("errors.unknown"));
    }
  };
}
