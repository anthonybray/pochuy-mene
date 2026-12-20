import uk from "./locales/uk.json";
import en from "./locales/en.json";

export type Lang = "uk" | "en";

const locales: Record<Lang, Record<string, string>> = { uk, en };

/** Chrome string lookup (buttons, labels, report template). */
export function t(lang: Lang, key: string): string {
  return locales[lang]?.[key] ?? locales.en[key] ?? key;
}

/** Pick a language out of a bilingual {uk, en} field from tree/service content. */
export function pick(field: unknown, lang: Lang): string {
  if (field == null) return "";
  if (typeof field === "string") return field;
  if (typeof field === "object") {
    const o = field as Record<string, unknown>;
    const v = o[lang] ?? o.en ?? o.uk;
    return typeof v === "string" ? v : "";
  }
  return String(field);
}

/** Language code -> display label used in fit notes. */
export const LANG_LABEL: Record<string, Record<Lang, string>> = {
  uk: { uk: "українською", en: "Ukrainian" },
  en: { uk: "англійською", en: "English" },
  ru: { uk: "російською", en: "Russian" },
};