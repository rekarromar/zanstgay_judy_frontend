type Values = Record<string, string>;
type HomeText = (key: string, values?: Values) => string;

// Small texts of the first page. Staff can change them; {count} and the like are filled in.
export function provideHomeText(texts: () => Record<string, string> | undefined): HomeText {
  const { t } = useI18n();
  const text: HomeText = (key, values = {}) => {
    const own = texts()?.[key];
    if (!own) return t(`home.${key}`, values);
    return own.replace(/\{(\w+)\}/g, (all, name: string) => values[name] ?? all);
  };
  provide("home-text", text);
  return text;
}

export const useHomeText = () => inject<HomeText>("home-text")!;
