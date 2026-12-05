import { useParams } from 'react-router-dom';
import { isLang, type Lang } from '@arka/shared';

export function useLang(): Lang {
  const { lang } = useParams();
  return isLang(lang) ? lang : 'en';
}

/** Builds a language-prefixed path: lp('te', '/seeds') -> '/te/seeds' */
export function lp(lang: Lang, path = ''): string {
  return `/${lang}${path === '/' ? '' : path}`;
}

export const api = (path: string, lang: Lang) => `/api/v1${path}${path.includes('?') ? '&' : '?'}lang=${lang}`;
