import { z } from 'zod';
import { LANGS } from './langs';
import { INDIAN_PHONE } from './enquiry';

/** Server-side enquiry validation (kept in its own file so the browser bundle doesn't include zod). */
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
  website: z.string().max(500).optional().default(''),
});
export type EnquiryInput = z.input<typeof enquirySchema>;
export type EnquiryData = z.output<typeof enquirySchema>;

