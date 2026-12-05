import type { Lang } from '@arka/shared';

export function formatPrice(n: number | null | undefined, currency = 'INR', lang: Lang = 'en'): string {
  if (n === null || n === undefined) return '';
  return new Intl.NumberFormat(`${lang}-IN`, { style: 'currency', currency, maximumFractionDigits: n % 1 === 0 ? 0 : 2 }).format(n);
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export function waNumber(phone: string): string {
  let d = phone.replace(/\D/g, '');
  if (d.length === 10) d = `91${d}`;
  return d;
}

export function waLink(phone: string, text?: string): string {
  return `https://wa.me/${waNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function displayText(v: string | string[]): string {
  return Array.isArray(v) ? v.join(', ') : v;
}
