import { z } from 'zod';
import { FIELD_TYPES } from '@arka/shared';

const s = (max = 5000) => z.string().max(max).optional().default('');

export const i18nReq = (max = 5000) => z.object({ en: z.string().trim().min(1, 'English text is required').max(max), te: s(max), hi: s(max) });
export const i18nOpt = (max = 5000) => z.object({ en: s(max), te: s(max), hi: s(max) }).partial().optional().nullable();

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes only')
  .max(100);

export const colorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #1f5e2e');

export const categorySchema = z.object({
  slug: slugSchema,
  name: i18nReq(120),
  sideLabel: i18nReq(60),
  description: i18nOpt(2000),
  seoTitle: i18nOpt(160),
  seoDescription: i18nOpt(320),
  accentColor: colorSchema.default('#1f5e2e'),
  imageId: z.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const fieldOptionSchema = z.object({
  id: z.number().int().positive().optional(),
  key: z.string().trim().regex(/^[a-z0-9_]+$/, 'Option key: lowercase letters, numbers, underscore').max(60),
  label: i18nReq(120),
  sortOrder: z.number().int().default(0),
});

export const fieldSchema = z.object({
  key: z.string().trim().regex(/^[a-z][a-z0-9_]*$/, 'Field key: lowercase letters, numbers, underscore').max(60),
  type: z.enum(FIELD_TYPES),
  label: i18nReq(120),
  unit: i18nOpt(60),
  helpText: i18nOpt(300),
  sortOrder: z.number().int().default(0),
  isRequired: z.boolean().default(false),
  showOnCard: z.boolean().default(false),
  isFilterable: z.boolean().default(false),
  isComparable: z.boolean().default(true),
  isActive: z.boolean().default(true),
  options: z.array(fieldOptionSchema).max(100).default([]),
});

const minMax = z.object({ min: z.number().nullable().optional(), max: z.number().nullable().optional() }).nullable().optional();
const seasonVal = z.union([z.boolean(), minMax]).nullable().optional();

export const specDataSchema = z
  .object({
    min: z.number().nullable().optional(),
    max: z.number().nullable().optional(),
    value: z.number().nullable().optional(),
    all: minMax,
    kharif: seasonVal,
    rabi: seasonVal,
    summer: seasonVal,
    option: z.string().max(60).nullable().optional(),
    options: z.array(z.string().max(60)).max(50).nullable().optional(),
    url: z.string().max(500).nullable().optional(),
  })
  .partial();

const specText = z
  .object({
    text: z.string().max(5000).optional(),
    items: z.array(z.string().max(500)).max(50).optional(),
    qualifier: z.string().max(120).optional(),
    note: z.string().max(500).optional(),
  })
  .partial();

export const productSchema = z.object({
  categoryId: z.number().int().positive(),
  slug: slugSchema,
  name: i18nReq(120),
  alias: i18nOpt(120),
  tagline: i18nOpt(200),
  shortDescription: i18nOpt(500),
  description: i18nOpt(10000),
  seoTitle: i18nOpt(160),
  seoDescription: i18nOpt(320),
  accentColor: colorSchema.default('#1f5e2e'),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  showPrice: z.boolean().nullable().default(null),
  specs: z
    .array(
      z.object({
        fieldId: z.number().int().positive(),
        data: specDataSchema.nullable().optional(),
        text: z.object({ en: specText.optional(), te: specText.optional(), hi: specText.optional() }).partial().nullable().optional(),
      }),
    )
    .max(100)
    .default([]),
  images: z.array(z.object({ mediaId: z.number().int().positive(), isPrimary: z.boolean().default(false) })).max(30).default([]),
  packs: z
    .array(
      z.object({
        id: z.number().int().positive().optional(),
        quantity: z.number().positive().max(100000),
        unit: z.enum(['KG', 'G']),
        price: z.number().nonnegative().nullable().optional(),
        mrp: z.number().nonnegative().nullable().optional(),
        isActive: z.boolean().default(true),
      }),
    )
    .max(20)
    .default([]),
  badgeIds: z.array(z.number().int().positive()).max(20).default([]),
});

export const badgeSchema = z.object({
  key: z.string().trim().regex(/^[a-z0-9_]+$/).max(60),
  label: i18nReq(60),
  icon: z.string().max(40).default('leaf'),
  sortOrder: z.number().int().default(0),
});

export const reorderSchema = z.object({ ids: z.array(z.number().int().positive()).max(1000) });

export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(200)
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), 'Use letters and numbers');
