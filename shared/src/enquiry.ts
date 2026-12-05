import { z } from 'zod';
import { LANGS } from './langs';

export const INDIAN_PHONE = /^(?:\+?91[\s-]?|0)?[6-9]\d{9}$/;

export function normalisePhone(p: string): string {
  const digits = p.replace(/\D/g, '');
  return digits.slice(-10);
}

export const enquirySchema = z.object({
  name: z.string().trim().min(2, 'name_required').max(120),
  phone: z
    .string()
    .trim()
    .transform((s) => s.replace(/[\s-]/g, ''))
    .refine((s) => INDIAN_PHONE.test(s), 'phone_invalid'),
  email: z.union([z.literal(''), z.string().trim().email('email_invalid').max(160)]).optional(),
  village: z.string().trim().max(120).optional().default(''),
  district: z.string().trim().max(120).optional().default(''),
  state: z.string().trim().max(80).optional().default(''),
  productIds: z.array(z.number().int().positive()).max(10).optional().default([]),
  quantity: z.string().trim().max(60).optional().default(''),
  message: z.string().trim().max(2000).optional().default(''),
  lang: z.enum(LANGS).default('en'),
  sourceUrl: z.string().max(500).optional().default(''),
  /** honeypot: must stay empty */
  website: z.string().max(0).optional().default(''),
});
export type EnquiryInput = z.input<typeof enquirySchema>;
export type EnquiryData = z.output<typeof enquirySchema>;

export interface WhatsAppDetails {
  name: string;
  phone: string;
  place?: string;
  products?: string[];
  quantity?: string;
  message?: string;
}

export function buildWhatsAppText(d: WhatsAppDetails, heading = 'New enquiry – Arka Seeds'): string {
  const lines = [
    `*${heading}*`,
    `Name: ${d.name}`,
    `Phone: ${d.phone}`,
    d.place ? `Place: ${d.place}` : '',
    d.products && d.products.length ? `Product: ${d.products.join(', ')}` : '',
    d.quantity ? `Quantity: ${d.quantity}` : '',
    d.message ? `Message: ${d.message}` : '',
  ];
  return lines.filter(Boolean).join('\n');
}

export function buildWhatsAppLink(number: string, text: string): string {
  let digits = (number || '').replace(/\D/g, '');
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
