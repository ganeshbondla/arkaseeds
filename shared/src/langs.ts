export const LANGS = ['en', 'te', 'hi'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'en';

export const LANG_META: Record<Lang, { label: string; native: string; htmlLang: string; ogLocale: string }> = {
  en: { label: 'English', native: 'English', htmlLang: 'en-IN', ogLocale: 'en_IN' },
  te: { label: 'Telugu', native: 'తెలుగు', htmlLang: 'te-IN', ogLocale: 'te_IN' },
  hi: { label: 'Hindi', native: 'हिन्दी', htmlLang: 'hi-IN', ogLocale: 'hi_IN' },
};

export function isLang(v: unknown): v is Lang {
  return typeof v === 'string' && (LANGS as readonly string[]).includes(v);
}

/** Per-language text map, e.g. { en: 'Paddy', te: 'వరి', hi: 'धान' }. Only `en` is required. */
export type I18nText = Partial<Record<Lang, string>> & { en?: string };

/** Pick a language's text, falling back to English, then any non-empty value. */
export function pickText(map: I18nText | null | undefined, lang: Lang): string {
  if (!map) return '';
  return (map[lang] || map.en || Object.values(map).find(Boolean) || '').trim();
}
