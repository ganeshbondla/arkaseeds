import { DEFAULT_LANG, isLang, pickText, type I18nText, type Lang } from '@arka/shared';
import type { Request } from 'express';

export function langOf(req: Request): Lang {
  const q = req.query.lang;
  if (isLang(q)) return q;
  return DEFAULT_LANG;
}

/** Safely read a translatable JSON column. */
export function t(value: unknown, lang: Lang): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return pickText(value as I18nText, lang);
}

export function asI18n(value: unknown): I18nText {
  if (!value || typeof value !== 'object') return {};
  return value as I18nText;
}
