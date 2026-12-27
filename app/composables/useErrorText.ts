import { apiCode, apiStatus } from "~/utils/api-fetch";

// Kurdish text for an error of the backend.
export function useErrorText() {
  const { t, te } = useI18n();
  return (error: unknown): string => {
    const code = apiCode(error);
    if (te(`errors.${code}`)) return t(`errors.${code}`);
    if (apiStatus(error) === 429) return t("errors.too_many");
    return t(apiStatus(error) ? "errors.unknown" : "errors.offline");
  };
}
