/**
 * Seed logic (used by the dev seed command, the production CLI and first start).
 * Seeds the database with the brochure catalogue.
 * Safe to run more than once: existing categories/products/content are left unchanged
 * (so admin edits are never overwritten). Use --reset-catalog to rebuild products from the brochure.
 *
 *   npm run db:seed
 *   SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='...' npm run db:seed
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { durationBounds, type SpecData } from '@arka/shared';
import { prisma } from '../../src/db';
import { processAndStore } from '../../src/services/media';
import { hashPassword } from '../../src/lib/auth';
import { BADGES, CATEGORIES, GLOBAL_FIELDS, PRODUCTS, type SeedField } from './data';
import { CONTENT } from './content';

let IMAGES_DIR = '';
let log: (m: string) => void = console.log;

const mediaCache = new Map<string, number>();
async function media(name: string, folder: string, alt?: string): Promise<number> {
  if (mediaCache.has(name)) return mediaCache.get(name)!;
  const existing = await prisma.media.findFirst({ where: { originalName: `${name}.jpg` } });
  if (existing) {
    mediaCache.set(name, existing.id);
    return existing.id;
  }
  const buf = await fs.readFile(path.join(IMAGES_DIR, `${name}.jpg`));
  const m = await processAndStore(buf, { originalName: `${name}.jpg`, folder, alt: alt ? { en: alt } : undefined });
  mediaCache.set(name, m.id);
  return m.id;
}

async function upsertField(categoryId: number | null, f: SeedField, sortOrder: number) {
  const existing = await prisma.specField.findFirst({ where: { categoryId, key: f.key } });
  if (existing) return existing;
  const row = await prisma.specField.create({
    data: {
      categoryId,
      key: f.key,
      type: f.type,
      label: f.label,
      unit: f.unit ?? undefined,
      sortOrder,
      showOnCard: !!f.showOnCard,
      isFilterable: !!f.isFilterable,
      isComparable: f.isComparable ?? true,
    },
  });
  for (const [i, o] of (f.options ?? []).entries()) {
    await prisma.specFieldOption.create({ data: { fieldId: row.id, key: o.key, label: o.label, sortOrder: i } });
  }
  return row;
}

export interface SeedOptions {
  imagesDir: string;
  reset?: boolean;
  log?: (m: string) => void;
}

/** Seeds the brochure catalogue. Existing rows are never overwritten (unless reset). */
export async function runSeed(opts: SeedOptions) {
  IMAGES_DIR = opts.imagesDir;
  log = opts.log ?? console.log;
  const reset = !!opts.reset;
  mediaCache.clear();
  log('Seeding Arka Seeds…');

  // Badges
  for (const [i, b] of BADGES.entries()) {
    await prisma.badge.upsert({ where: { key: b.key }, create: { ...b, sortOrder: i }, update: {} });
  }
  const badges = new Map((await prisma.badge.findMany()).map((b) => [b.key, b.id]));

  // Global fields
  for (const [i, f] of GLOBAL_FIELDS.entries()) await upsertField(null, f, 100 + i);

  // Categories + templates
  const catIds = new Map<string, number>();
  for (const [i, c] of CATEGORIES.entries()) {
    let cat = await prisma.category.findUnique({ where: { slug: c.slug } });
    if (!cat) {
      const imageId = await media(c.image, 'categories', c.name.en);
      cat = await prisma.category.create({
        data: { slug: c.slug, name: c.name, sideLabel: c.sideLabel, description: c.description, accentColor: c.accentColor, imageId, sortOrder: i },
      });
      log(`  + category ${c.slug}`);
    }
    catIds.set(c.slug, cat.id);
    for (const [j, f] of c.fields.entries()) await upsertField(cat.id, f, j);
  }

  // Products
  if (reset) {
    await prisma.product.deleteMany({ where: { slug: { in: PRODUCTS.map((p) => p.slug) } } });
    log('  (reset) removed brochure products');
  }
  for (const [i, p] of PRODUCTS.entries()) {
    if (await prisma.product.findUnique({ where: { slug: p.slug } })) continue;
    const categoryId = catIds.get(p.category)!;
    const fields = await prisma.specField.findMany({ where: { categoryId } });
    const fieldId = (key: string) => fields.find((f) => f.key === key)?.id;
    const dur = p.specs.crop_duration?.data as SpecData | undefined;
    const bounds = durationBounds(dur ?? null);
    const imageId = await media(p.image, 'products', `${p.name} seed bag`);
    await prisma.product.create({
      data: {
        categoryId,
        slug: p.slug,
        name: { en: p.name, te: p.name, hi: p.name },
        alias: p.alias ?? undefined,
        tagline: p.tagline,
        accentColor: p.accentColor,
        isFeatured: !!p.featured,
        sortOrder: i,
        durationMinDays: bounds.min,
        durationMaxDays: bounds.max,
        specValues: {
          create: Object.entries(p.specs)
            .filter(([k]) => fieldId(k))
            .map(([k, v]) => ({ fieldId: fieldId(k)!, data: (v.data ?? {}) as object, text: (v.text ?? {}) as object })),
        },
        images: { create: [{ mediaId: imageId, isPrimary: true, sortOrder: 0 }] },
        packs: { create: p.packs.map((pk, k) => ({ quantity: pk.quantity, unit: pk.unit, sortOrder: k })) },
        badges: { create: p.badges.filter((b) => badges.has(b)).map((b) => ({ badgeId: badges.get(b)! })) },
      },
    });
    log(`  + product ${p.slug}`);
  }

  // Content blocks
  for (const [i, c] of CONTENT.entries()) {
    if (await prisma.contentBlock.findUnique({ where: { key: c.key } })) continue;
    const data = JSON.parse(JSON.stringify(c.data)) as Record<string, unknown>;
    for (const [k, v] of Object.entries(data)) {
      if (k.endsWith('Media') && typeof v === 'string') {
        data[`${k}Id`] = await media(v, 'content');
        delete data[k];
      }
    }
    await prisma.contentBlock.create({ data: { key: c.key, type: c.type, data: data as object, sortOrder: i } });
    log(`  + content ${c.key}`);
  }

  // First admin
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (email && password) {
    if (!(await prisma.admin.findUnique({ where: { email } }))) {
      await prisma.admin.create({ data: { email, name: process.env.SEED_ADMIN_NAME || 'Administrator', role: 'SUPER_ADMIN', passwordHash: await hashPassword(password) } });
      log(`  + admin ${email}`);
    }
  } else if ((await prisma.admin.count()) === 0) {
    log('  ! No admin yet. Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD and run the seed again, or run: npm run admin:create');
  }

  log('Done.');
}

