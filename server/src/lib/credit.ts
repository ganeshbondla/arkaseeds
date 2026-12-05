import type { CreditDTO, Lang } from '@arka/shared';
import { config } from '../config';

const DEFAULT_TEXT: Record<Lang, string> = {
  en: 'Designed & developed by',
  te: 'రూపకల్పన & అభివృద్ధి:',
  hi: 'डिज़ाइन और विकास:',
};

/** Developer credit from the environment (CREDIT_NAME, CREDIT_URL, CREDIT_TEXT[_TE|_HI]). Null when CREDIT_NAME is empty. */
export function getCredit(lang: Lang = 'en'): CreditDTO | null {
  const name = config.CREDIT_NAME.trim();
  if (!name) return null;
  const custom = { en: config.CREDIT_TEXT, te: config.CREDIT_TEXT_TE, hi: config.CREDIT_TEXT_HI }[lang].trim();
  // A custom English text (e.g. "Designed & maintained by") is used for every language unless a translation is given.
  const text = custom || config.CREDIT_TEXT.trim() || DEFAULT_TEXT[lang];
  let url = config.CREDIT_URL.trim();
  if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
  return { text, name, url: url || null };
}
