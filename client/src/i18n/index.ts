/**
 * Tiny translation helper (replaces i18next to keep the site fast).
 * Supports nested keys ("nav.home"), {{placeholders}} and plurals via "_one"/"_other" suffixes.
 */
import { useSyncExternalStore } from 'react';
import en from './locales/en.json';
import te from './locales/te.json';
import hi from './locales/hi.json';

type Dict = Record<string, unknown>;
const resources: Record<string, Dict> = { en, te, hi };

let language = (document.documentElement.lang || 'en').slice(0, 2);
if (!resources[language]) language = 'en';
const listeners = new Set<() => void>();

function lookup(dict: Dict, key: string): string | undefined {
  let cur: unknown = dict;
  for (const part of key.split('.')) {
    if (cur && typeof cur === 'object') cur = (cur as Dict)[part];
    else return undefined;
  }
  return typeof cur === 'string' ? cur : undefined;
}

export type TOptions = Record<string, unknown> & { count?: number; defaultValue?: string };

export function translate(key: string, opts: TOptions = {}, lang = language): string {
  const dicts = [resources[lang]!, resources.en!];
  let str: string | undefined;
  if (typeof opts.count === 'number') {
    const form = new Intl.PluralRules(lang).select(opts.count);
    for (const d of dicts) {
      str = lookup(d, `${key}_${form}`) ?? lookup(d, `${key}_other`);
      if (str) break;
    }
  }
  if (!str) for (const d of dicts) if ((str = lookup(d, key))) break;
  if (!str) return opts.defaultValue ?? key;
  return str.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => (opts[k] === undefined ? '' : String(opts[k])));
}

export const i18n = {
  get language() {
    return language;
  },
  changeLanguage(l: string) {
    if (!resources[l] || l === language) return;
    language = l;
    listeners.forEach((fn) => fn());
  },
};

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function useTranslation() {
  const lang = useSyncExternalStore(subscribe, () => language);
  return { t: (key: string, opts?: TOptions) => translate(key, opts, lang), i18n };
}

export default i18n;
