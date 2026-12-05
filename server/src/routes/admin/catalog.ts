import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { durationBounds, LANGS, type SpecData } from '@arka/shared';
import { prisma, type Prisma } from '../../db';
import { cache } from '../../lib/cache';
import { ah, badRequest, HttpError, idParam, notFound, parse } from '../../lib/http';
import { audit } from '../../lib/auth';
import { deleteMediaFiles, imageProcessingAvailable, MAX_UPLOAD_BYTES, processAndStore } from '../../services/media';
import { badgeSchema, categorySchema, fieldSchema, productSchema, reorderSchema } from './schemas';

export const catalogRouter = Router();

const j = (v: unknown) => (v === undefined || v === null ? undefined : (v as Prisma.InputJsonValue));
const jn = (v: unknown) => (v === undefined ? undefined : v === null ? (null as unknown as Prisma.InputJsonValue) : (v as Prisma.InputJsonValue));

async function addRedirect(from: string, to: string) {
  if (from === to) return;
  await prisma.redirect.deleteMany({ where: { fromPath: to } });
  await prisma.redirect.upsert({ where: { fromPath: from }, create: { fromPath: from, toPath: to }, update: { toPath: to } });
  // keep chains short: anything pointing to `from` now points to `to`
  await prisma.redirect.updateMany({ where: { toPath: from }, data: { toPath: to } });
}

/* ---------------- Categories ---------------- */

catalogRouter.get(
  '/categories',
  ah(async (_req, res) => {
    const rows = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      include: { image: true, _count: { select: { products: true, fields: true } } },
    });
    res.json(rows);
  }),
);

catalogRouter.get(
  '/categories/:id',
  ah(async (req, res) => {
    const row = await prisma.category.findUnique({
      where: { id: idParam(req) },
      include: { image: true, fields: { include: { options: { orderBy: { sortOrder: 'asc' } } }, orderBy: { sortOrder: 'asc' } } },
    });
    if (!row) throw notFound();
    res.json(row);
  }),
);

catalogRouter.post(
  '/categories',
  ah(async (req, res) => {
    const d = parse(categorySchema, req.body);
    const row = await prisma.category.create({
      data: { ...d, name: d.name, sideLabel: d.sideLabel, description: j(d.description), seoTitle: j(d.seoTitle), seoDescription: j(d.seoDescription) },
    });
    cache.clear();
    await audit(req, 'create', 'category', row.id, d.name.en);
    res.status(201).json(row);
  }),
);

catalogRouter.put(
  '/categories/:id',
  ah(async (req, res) => {
    const id = idParam(req);
    const d = parse(categorySchema, req.body);
    const before = await prisma.category.findUnique({ where: { id }, include: { products: { select: { slug: true } } } });
    if (!before) throw notFound();
    const row = await prisma.category.update({
      where: { id },
      data: { ...d, description: jn(d.description), seoTitle: jn(d.seoTitle), seoDescription: jn(d.seoDescription) },
    });
    if (before.slug !== d.slug) {
      for (const l of LANGS) {
        await addRedirect(`/${l}/seeds/${before.slug}`, `/${l}/seeds/${d.slug}`);
        for (const p of before.products) await addRedirect(`/${l}/seeds/${before.slug}/${p.slug}`, `/${l}/seeds/${d.slug}/${p.slug}`);
      }
    }
    cache.clear();
    await audit(req, 'update', 'category', id, d.name.en);
    res.json(row);
  }),
);

catalogRouter.delete(
  '/categories/:id',
  ah(async (req, res) => {
    const id = idParam(req);
    const count = await prisma.product.count({ where: { categoryId: id } });
    if (count > 0) throw badRequest(`This category still has ${count} product(s). Move or delete them first, or hide the category instead.`);
    await prisma.category.delete({ where: { id } });
    cache.clear();
    await audit(req, 'delete', 'category', id);
    res.json({ ok: true });
  }),
);

catalogRouter.put(
  '/categories-order',
  ah(async (req, res) => {
    const { ids } = parse(reorderSchema, req.body);
    await prisma.$transaction(ids.map((id, i) => prisma.category.update({ where: { id }, data: { sortOrder: i } })));
    cache.clear();
    res.json({ ok: true });
  }),
);

/* ---------------- Spec fields (category templates) ---------------- */

catalogRouter.get(
  '/fields',
  ah(async (req, res) => {
    const categoryId = req.query.categoryId === 'global' ? null : Number(req.query.categoryId) || undefined;
    const rows = await prisma.specField.findMany({
      where: categoryId === undefined ? {} : { categoryId },
      include: { options: { orderBy: { sortOrder: 'asc' } }, _count: { select: { values: true } } },
      orderBy: [{ categoryId: 'asc' }, { sortOrder: 'asc' }],
    });
    res.json(rows);
  }),
);

async function saveFieldOptions(fieldId: number, options: z.infer<typeof fieldSchema>['options']) {
  const existing = await prisma.specFieldOption.findMany({ where: { fieldId } });
  const keep = new Set<number>();
  for (const [i, o] of options.entries()) {
    const match = existing.find((e) => (o.id && e.id === o.id) || e.key === o.key);
    if (match) {
      await prisma.specFieldOption.update({ where: { id: match.id }, data: { key: o.key, label: o.label, sortOrder: i } });
      keep.add(match.id);
    } else {
      const c = await prisma.specFieldOption.create({ data: { fieldId, key: o.key, label: o.label, sortOrder: i } });
      keep.add(c.id);
    }
  }
  const remove = existing.filter((e) => !keep.has(e.id)).map((e) => e.id);
  if (remove.length) await prisma.specFieldOption.deleteMany({ where: { id: { in: remove } } });
}

catalogRouter.post(
  '/fields',
  ah(async (req, res) => {
    const categoryId = req.body?.categoryId === null ? null : Number(req.body?.categoryId);
    if (categoryId !== null && !Number.isInteger(categoryId)) throw badRequest('categoryId is required (or null for a global field)');
    const d = parse(fieldSchema, req.body);
    const { options, ...rest } = d;
    const row = await prisma.specField.create({
      data: { ...rest, categoryId, unit: j(d.unit), helpText: j(d.helpText) },
    });
    await saveFieldOptions(row.id, options);
    cache.clear();
    await audit(req, 'create', 'field', row.id, d.label.en);
    res.status(201).json(row);
  }),
);

catalogRouter.put(
  '/fields/:id',
  ah(async (req, res) => {
    const id = idParam(req);
    const d = parse(fieldSchema, req.body);
    const before = await prisma.specField.findUnique({ where: { id }, include: { _count: { select: { values: true } } } });
    if (!before) throw notFound();
    if (before.type !== d.type && before._count.values > 0)
      throw badRequest('The type cannot change because products already have values for this field. Create a new field instead.');
    const { options, ...rest } = d;
    const row = await prisma.specField.update({ where: { id }, data: { ...rest, unit: jn(d.unit), helpText: jn(d.helpText) } });
    await saveFieldOptions(id, options);
    cache.clear();
    await audit(req, 'update', 'field', id, d.label.en);
    res.json(row);
  }),
);

catalogRouter.delete(
  '/fields/:id',
  ah(async (req, res) => {
    const id = idParam(req);
    const used = await prisma.productSpecValue.count({ where: { fieldId: id } });
    if (used > 0 && req.query.force !== '1')
      throw new HttpError(409, `${used} product(s) have a value for this field. Hide the field instead, or delete with force to remove those values.`);
    await prisma.specField.delete({ where: { id } });
    cache.clear();
    await audit(req, 'delete', 'field', id);
    res.json({ ok: true });
  }),
);

catalogRouter.put(
  '/fields-order',
  ah(async (req, res) => {
    const { ids } = parse(reorderSchema, req.body);
    await prisma.$transaction(ids.map((id, i) => prisma.specField.update({ where: { id }, data: { sortOrder: i } })));
    cache.clear();
    res.json({ ok: true });
  }),
);

/* ---------------- Products ---------------- */

const adminProductInclude = {
  category: { select: { id: true, slug: true, name: true } },
  specValues: true,
  images: { include: { media: true }, orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
  packs: { orderBy: { sortOrder: 'asc' } },
  badges: true,
} satisfies Prisma.ProductInclude;

catalogRouter.get(
  '/products',
  ah(async (req, res) => {
    const where: Prisma.ProductWhereInput = {};
    if (req.query.categoryId) where.categoryId = Number(req.query.categoryId);
    if (req.query.status === 'active') where.isActive = true;
    if (req.query.status === 'hidden') where.isActive = false;
    if (req.query.featured === '1') where.isFeatured = true;
    const rows = await prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, slug: true, name: true } },
        images: { include: { media: true }, orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
        packs: { orderBy: { sortOrder: 'asc' } },
      },
      orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }, { id: 'asc' }],
    });
    const q = String(req.query.q || '').trim().toLowerCase();
    res.json(q ? rows.filter((r) => JSON.stringify([r.name, r.alias, r.slug]).toLowerCase().includes(q)) : rows);
  }),
);

catalogRouter.get(
  '/products/:id',
  ah(async (req, res) => {
    const row = await prisma.product.findUnique({ where: { id: idParam(req) }, include: adminProductInclude });
    if (!row) throw notFound();
    res.json(row);
  }),
);

async function writeProductChildren(tx: Prisma.TransactionClient, productId: number, d: z.infer<typeof productSchema>) {
  // specs: replace all
  await tx.productSpecValue.deleteMany({ where: { productId } });
  const fields = await tx.specField.findMany({ where: { id: { in: d.specs.map((s) => s.fieldId) } } });
  const fieldIds = new Set(fields.map((f) => f.id));
  const specs = d.specs.filter((s) => fieldIds.has(s.fieldId));
  if (specs.length) {
    await tx.productSpecValue.createMany({
      data: specs.map((s) => ({ productId, fieldId: s.fieldId, data: j(s.data) ?? {}, text: j(s.text) ?? {} })),
    });
  }
  // derived duration
  const durField = fields.find((f) => f.type === 'SEASON_DURATION');
  const durSpec = durField ? specs.find((s) => s.fieldId === durField.id) : undefined;
  const b = durationBounds((durSpec?.data || null) as SpecData | null);
  await tx.product.update({ where: { id: productId }, data: { durationMinDays: b.min, durationMaxDays: b.max } });

  // images
  await tx.productImage.deleteMany({ where: { productId } });
  const hasPrimary = d.images.some((i) => i.isPrimary);
  if (d.images.length) {
    await tx.productImage.createMany({
      data: d.images.map((im, i) => ({ productId, mediaId: im.mediaId, sortOrder: i, isPrimary: hasPrimary ? im.isPrimary : i === 0 })),
    });
  }

  // packs: update existing by id, create new, delete removed
  const existing = await tx.productPack.findMany({ where: { productId } });
  const keep = new Set<number>();
  for (const [i, p] of d.packs.entries()) {
    const data = { quantity: p.quantity, unit: p.unit, price: p.price ?? null, mrp: p.mrp ?? null, isActive: p.isActive, sortOrder: i };
    if (p.id && existing.some((e) => e.id === p.id)) {
      await tx.productPack.update({ where: { id: p.id }, data });
      keep.add(p.id);
    } else {
      const c = await tx.productPack.create({ data: { ...data, productId } });
      keep.add(c.id);
    }
  }
  await tx.productPack.deleteMany({ where: { productId, id: { notIn: [...keep] } } });

  // badges
  await tx.productBadge.deleteMany({ where: { productId } });
  if (d.badgeIds.length) await tx.productBadge.createMany({ data: [...new Set(d.badgeIds)].map((badgeId) => ({ productId, badgeId })), skipDuplicates: true });
}

function productScalars(d: z.infer<typeof productSchema>) {
  return {
    categoryId: d.categoryId,
    slug: d.slug,
    name: d.name,
    alias: jn(d.alias),
    tagline: jn(d.tagline),
    shortDescription: jn(d.shortDescription),
    description: jn(d.description),
    seoTitle: jn(d.seoTitle),
    seoDescription: jn(d.seoDescription),
    accentColor: d.accentColor,
    isFeatured: d.isFeatured,
    isActive: d.isActive,
    sortOrder: d.sortOrder,
    showPrice: d.showPrice,
  };
}

catalogRouter.post(
  '/products',
  ah(async (req, res) => {
    const d = parse(productSchema, req.body);
    const id = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({ data: productScalars(d) as Prisma.ProductUncheckedCreateInput });
      await writeProductChildren(tx, p.id, d);
      return p.id;
    });
    cache.clear();
    await audit(req, 'create', 'product', id, d.name.en);
    res.status(201).json(await prisma.product.findUnique({ where: { id }, include: adminProductInclude }));
  }),
);

catalogRouter.put(
  '/products/:id',
  ah(async (req, res) => {
    const id = idParam(req);
    const d = parse(productSchema, req.body);
    const before = await prisma.product.findUnique({ where: { id }, include: { category: true } });
    if (!before) throw notFound();
    await prisma.$transaction(async (tx) => {
      await tx.product.update({ where: { id }, data: productScalars(d) as Prisma.ProductUncheckedUpdateInput });
      await writeProductChildren(tx, id, d);
    });
    const after = await prisma.product.findUnique({ where: { id }, include: { category: true } });
    if (after && (before.slug !== after.slug || before.category.slug !== after.category.slug)) {
      for (const l of LANGS) await addRedirect(`/${l}/seeds/${before.category.slug}/${before.slug}`, `/${l}/seeds/${after.category.slug}/${after.slug}`);
    }
    cache.clear();
    await audit(req, 'update', 'product', id, d.name.en);
    res.json(await prisma.product.findUnique({ where: { id }, include: adminProductInclude }));
  }),
);

catalogRouter.patch(
  '/products/:id',
  ah(async (req, res) => {
    const id = idParam(req);
    const d = parse(z.object({ isActive: z.boolean().optional(), isFeatured: z.boolean().optional() }), req.body);
    const row = await prisma.product.update({ where: { id }, data: d });
    cache.clear();
    await audit(req, 'update', 'product', id, JSON.stringify(d));
    res.json(row);
  }),
);

catalogRouter.post(
  '/products/:id/duplicate',
  ah(async (req, res) => {
    const id = idParam(req);
    const src = await prisma.product.findUnique({ where: { id }, include: adminProductInclude });
    if (!src) throw notFound();
    let slug = `${src.slug}-copy`;
    for (let i = 2; await prisma.product.findUnique({ where: { slug } }); i++) slug = `${src.slug}-copy-${i}`;
    const name = { ...(src.name as Record<string, string>) };
    name.en = `${name.en} (copy)`;
    const newId = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          categoryId: src.categoryId,
          slug,
          name,
          alias: j(src.alias),
          tagline: j(src.tagline),
          shortDescription: j(src.shortDescription),
          description: j(src.description),
          accentColor: src.accentColor,
          isFeatured: false,
          isActive: false,
          sortOrder: src.sortOrder + 1,
          showPrice: src.showPrice,
          durationMinDays: src.durationMinDays,
          durationMaxDays: src.durationMaxDays,
        },
      });
      if (src.specValues.length)
        await tx.productSpecValue.createMany({ data: src.specValues.map((v) => ({ productId: p.id, fieldId: v.fieldId, data: j(v.data) ?? {}, text: j(v.text) ?? {} })) });
      if (src.packs.length)
        await tx.productPack.createMany({ data: src.packs.map((k) => ({ productId: p.id, quantity: k.quantity, unit: k.unit, price: k.price, mrp: k.mrp, isActive: k.isActive, sortOrder: k.sortOrder })) });
      if (src.badges.length) await tx.productBadge.createMany({ data: src.badges.map((b) => ({ productId: p.id, badgeId: b.badgeId })) });
      return p.id;
    });
    cache.clear();
    await audit(req, 'duplicate', 'product', newId, `from #${id}`);
    res.status(201).json({ id: newId });
  }),
);

catalogRouter.delete(
  '/products/:id',
  ah(async (req, res) => {
    const id = idParam(req);
    await prisma.product.delete({ where: { id } });
    cache.clear();
    await audit(req, 'delete', 'product', id);
    res.json({ ok: true });
  }),
);

catalogRouter.put(
  '/products-order',
  ah(async (req, res) => {
    const { ids } = parse(reorderSchema, req.body);
    await prisma.$transaction(ids.map((id, i) => prisma.product.update({ where: { id }, data: { sortOrder: i } })));
    cache.clear();
    res.json({ ok: true });
  }),
);

/* ---------------- Badges ---------------- */

catalogRouter.get(
  '/badges',
  ah(async (_req, res) => {
    res.json(await prisma.badge.findMany({ orderBy: { sortOrder: 'asc' } }));
  }),
);
catalogRouter.post(
  '/badges',
  ah(async (req, res) => {
    const d = parse(badgeSchema, req.body);
    const row = await prisma.badge.create({ data: d });
    cache.clear();
    res.status(201).json(row);
  }),
);
catalogRouter.put(
  '/badges/:id',
  ah(async (req, res) => {
    const d = parse(badgeSchema, req.body);
    const row = await prisma.badge.update({ where: { id: idParam(req) }, data: d });
    cache.clear();
    res.json(row);
  }),
);
catalogRouter.delete(
  '/badges/:id',
  ah(async (req, res) => {
    await prisma.badge.delete({ where: { id: idParam(req) } });
    cache.clear();
    res.json({ ok: true });
  }),
);

/* ---------------- Media ---------------- */

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES, files: 10 } });

catalogRouter.get(
  '/media/capabilities',
  ah(async (_req, res) => {
    res.json({ serverProcessing: await imageProcessingAvailable(), maxBytes: MAX_UPLOAD_BYTES });
  }),
);

catalogRouter.get(
  '/media',
  ah(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = 48;
    const q = String(req.query.q || '').trim();
    const where: Prisma.MediaWhereInput = q ? { originalName: { contains: q } } : {};
    const [items, total] = await Promise.all([
      prisma.media.findMany({ where, orderBy: { id: 'desc' }, skip: (page - 1) * pageSize, take: pageSize, include: { _count: { select: { productImages: true, categories: true } } } }),
      prisma.media.count({ where }),
    ]);
    res.json({ items, total, page, pageSize });
  }),
);

catalogRouter.get(
  '/media/:id',
  ah(async (req, res) => {
    const m = await prisma.media.findUnique({ where: { id: idParam(req) }, include: { _count: { select: { productImages: true, categories: true } } } });
    if (!m) throw notFound();
    res.json(m);
  }),
);

catalogRouter.post(
  '/media',
  upload.array('files', 10),
  ah(async (req, res) => {
    const files = (req.files as Express.Multer.File[]) || [];
    if (!files.length) throw badRequest('No files uploaded');
    const folder = String(req.body?.folder || 'products');
    const widths = String(req.body?.widths || '').split(',').map(Number);
    const heights = String(req.body?.heights || '').split(',').map(Number);
    const out = [];
    for (const [i, f] of files.entries()) {
      out.push(
        await processAndStore(f.buffer, {
          originalName: f.originalname,
          folder,
          clientWidth: widths[i],
          clientHeight: heights[i],
        }),
      );
    }
    await audit(req, 'upload', 'media', out.map((m) => m.id).join(','), `${out.length} file(s)`);
    res.status(201).json(out);
  }),
);

catalogRouter.patch(
  '/media/:id',
  ah(async (req, res) => {
    const d = parse(z.object({ alt: z.object({ en: z.string().max(200).optional(), te: z.string().max(200).optional(), hi: z.string().max(200).optional() }) }), req.body);
    const row = await prisma.media.update({ where: { id: idParam(req) }, data: { alt: d.alt } });
    cache.clear();
    res.json(row);
  }),
);

catalogRouter.delete(
  '/media/:id',
  ah(async (req, res) => {
    const id = idParam(req);
    const m = await prisma.media.findUnique({ where: { id }, include: { _count: { select: { productImages: true, categories: true } } } });
    if (!m) throw notFound();
    if ((m._count.productImages > 0 || m._count.categories > 0) && req.query.force !== '1')
      throw new HttpError(409, 'This image is used by a product or category. Remove it there first.');
    await prisma.media.delete({ where: { id } });
    await deleteMediaFiles(m);
    cache.clear();
    await audit(req, 'delete', 'media', id, m.originalName);
    res.json({ ok: true });
  }),
);
