import { Router } from 'express';
import { z } from 'zod';
import { prisma, type Prisma } from '../../db';
import { cache } from '../../lib/cache';
import { ah, badRequest, HttpError, idParam, notFound, parse } from '../../lib/http';
import { audit, hashPassword, publicAdmin, requireRole, type AuthedRequest } from '../../lib/auth';
import { getSettingsForAdmin, SETTING_DEFAULTS, updateSettings, type Settings } from '../../services/settings';
import { sendEnquiryEmails, sendTestEmail } from '../../services/mailer';
import { passwordSchema } from './schemas';

export const siteRouter = Router();

/* ---------------- Dashboard ---------------- */
siteRouter.get(
  '/dashboard',
  ah(async (_req, res) => {
    const weekAgo = new Date(Date.now() - 7 * 86400_000);
    const [products, activeProducts, categories, newEnquiries, weekEnquiries, failedEmails, recentEnquiries, recentActivity] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { isActive: true } }),
      prisma.category.count(),
      prisma.enquiry.count({ where: { status: 'NEW' } }),
      prisma.enquiry.count({ where: { createdAt: { gte: weekAgo }, status: { not: 'SPAM' } } }),
      prisma.enquiry.count({ where: { emailStatus: 'FAILED' } }),
      prisma.enquiry.findMany({
        where: { status: { not: 'SPAM' } },
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: { products: { include: { product: { select: { name: true } } } } },
      }),
      prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 10, include: { admin: { select: { name: true } } } }),
    ]);
    res.json({ products, activeProducts, categories, newEnquiries, weekEnquiries, failedEmails, recentEnquiries, recentActivity });
  }),
);

/* ---------------- Enquiries ---------------- */
const STATUSES = ['NEW', 'CONTACTED', 'CONVERTED', 'CLOSED', 'SPAM'] as const;

function enquiryWhere(q: Record<string, unknown>): Prisma.EnquiryWhereInput {
  const where: Prisma.EnquiryWhereInput = {};
  if (typeof q.status === 'string' && (STATUSES as readonly string[]).includes(q.status)) where.status = q.status as (typeof STATUSES)[number];
  else where.status = { not: 'SPAM' };
  if (q.productId) where.products = { some: { productId: Number(q.productId) } };
  const created: Prisma.DateTimeFilter = {};
  if (typeof q.from === 'string' && q.from) created.gte = new Date(q.from);
  if (typeof q.to === 'string' && q.to) created.lte = new Date(`${q.to}T23:59:59`);
  if (created.gte || created.lte) where.createdAt = created;
  const s = typeof q.q === 'string' ? q.q.trim() : '';
  if (s) where.OR = [{ name: { contains: s } }, { phone: { contains: s } }, { district: { contains: s } }, { village: { contains: s } }, { email: { contains: s } }];
  return where;
}

siteRouter.get(
  '/enquiries',
  ah(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Number(req.query.pageSize) || 25);
    const where = enquiryWhere(req.query as Record<string, unknown>);
    const [items, total] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { products: { include: { product: { select: { id: true, name: true, slug: true } } } } },
      }),
      prisma.enquiry.count({ where }),
    ]);
    res.json({ items, total, page, pageSize });
  }),
);

function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // prevent spreadsheet formula injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

siteRouter.get(
  '/enquiries/export.csv',
  ah(async (req, res) => {
    const rows = await prisma.enquiry.findMany({
      where: enquiryWhere(req.query as Record<string, unknown>),
      orderBy: { createdAt: 'desc' },
      take: 10000,
      include: { products: { include: { product: { select: { name: true } } } } },
    });
    const header = ['ID', 'Date', 'Name', 'Phone', 'Email', 'Village/Mandal', 'District', 'State', 'Products', 'Quantity', 'Message', 'Language', 'Status', 'Notes'];
    const lines = rows.map((r) =>
      [
        r.id,
        r.createdAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        r.name,
        r.phone,
        r.email,
        r.village,
        r.district,
        r.state,
        r.products.map((p) => (p.product.name as Record<string, string>).en).join('; '),
        r.quantity,
        r.message,
        r.lang,
        r.status,
        r.adminNotes,
      ]
        .map(csvCell)
        .join(','),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="arka-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(`﻿${[header.join(','), ...lines].join('\r\n')}`);
  }),
);

siteRouter.get(
  '/enquiries/:id',
  ah(async (req, res) => {
    const row = await prisma.enquiry.findUnique({
      where: { id: idParam(req) },
      include: { products: { include: { product: { select: { id: true, name: true, slug: true, category: { select: { slug: true } } } } } } },
    });
    if (!row) throw notFound();
    res.json(row);
  }),
);

siteRouter.patch(
  '/enquiries/:id',
  ah(async (req, res) => {
    const d = parse(z.object({ status: z.enum(STATUSES).optional(), adminNotes: z.string().max(5000).optional() }), req.body);
    const row = await prisma.enquiry.update({ where: { id: idParam(req) }, data: d });
    await audit(req, 'update', 'enquiry', row.id, d.status);
    res.json(row);
  }),
);

siteRouter.post(
  '/enquiries/:id/resend-email',
  ah(async (req, res) => {
    const id = idParam(req);
    await prisma.enquiry.update({ where: { id }, data: { emailStatus: 'PENDING', emailAttempts: 0 } });
    await sendEnquiryEmails(id);
    res.json(await prisma.enquiry.findUnique({ where: { id } }));
  }),
);

siteRouter.delete(
  '/enquiries/:id',
  requireRole('SUPER_ADMIN'),
  ah(async (req, res) => {
    const id = idParam(req);
    await prisma.enquiry.delete({ where: { id } });
    await audit(req, 'delete', 'enquiry', id);
    res.json({ ok: true });
  }),
);

/* ---------------- Settings ---------------- */
siteRouter.get(
  '/settings',
  ah(async (_req, res) => {
    res.json(await getSettingsForAdmin());
  }),
);

const i18n = z.object({ en: z.string().max(2000), te: z.string().max(2000).optional(), hi: z.string().max(2000).optional() });
const settingsPatch = z
  .object({
    'company.name': z.string().min(1).max(120),
    'company.tagline': i18n,
    'company.secondaryTagline': i18n,
    'brand.logoMediaId': z.number().int().positive().nullable(),
    'contact.phone': z.string().max(40),
    'contact.whatsapp': z.string().max(40),
    'contact.email': z.union([z.literal(''), z.string().email()]),
    'contact.address': i18n,
    'contact.mapUrl': z.string().max(1000),
    'contact.mapEmbedUrl': z.union([z.literal(''), z.string().url().max(1000)]),
    'contact.geo': z.object({ lat: z.number().nullable(), lng: z.number().nullable() }),
    'social.links': z.object({ facebook: z.string().max(300).optional(), instagram: z.string().max(300).optional(), youtube: z.string().max(300).optional(), x: z.string().max(300).optional() }),
    'prices.show': z.boolean(),
    'prices.currency': z.string().max(5),
    'enquiry.recipients': z.array(z.string().email()).max(10),
    'enquiry.autoReply': z.boolean(),
    smtp: z.object({
      host: z.string().max(200),
      port: z.number().int().min(1).max(65535),
      secure: z.boolean(),
      user: z.string().max(200),
      password: z.string().max(300).optional(),
      fromName: z.string().max(120),
      fromEmail: z.union([z.literal(''), z.string().email()]),
    }),
    'seo.defaultTitle': i18n,
    'seo.defaultDescription': i18n,
    'seo.gscVerification': z.string().max(200),
    'analytics.gaId': z.union([z.literal(''), z.string().regex(/^G-[A-Z0-9]+$/, 'Google Analytics ID looks like G-XXXXXXX')]),
  })
  .partial();

siteRouter.put(
  '/settings',
  ah(async (req, res) => {
    const d = parse(settingsPatch, req.body);
    await updateSettings(d as Partial<Settings>);
    await audit(req, 'update', 'settings', null, Object.keys(d).join(', '));
    res.json(await getSettingsForAdmin());
  }),
);

siteRouter.get('/settings/defaults', (_req, res) => {
  res.json(SETTING_DEFAULTS);
});

siteRouter.post(
  '/settings/test-email',
  ah(async (req, res) => {
    const { to } = parse(z.object({ to: z.string().email() }), req.body);
    try {
      await sendTestEmail(to);
    } catch (e) {
      throw new HttpError(400, `Email failed: ${(e as Error).message}`);
    }
    res.json({ ok: true });
  }),
);

/* ---------------- Content blocks ---------------- */
siteRouter.get(
  '/content',
  ah(async (_req, res) => {
    res.json(await prisma.contentBlock.findMany({ orderBy: [{ sortOrder: 'asc' }, { key: 'asc' }] }));
  }),
);
siteRouter.put(
  '/content/:key',
  ah(async (req, res) => {
    const key = String(req.params.key);
    if (!/^[a-z0-9_.-]{2,80}$/.test(key)) throw badRequest('Invalid key');
    const d = parse(z.object({ type: z.string().max(40).default('custom'), data: z.record(z.string(), z.unknown()), isActive: z.boolean().default(true) }), req.body);
    if (JSON.stringify(d.data).length > 100_000) throw badRequest('Content too large');
    const row = await prisma.contentBlock.upsert({
      where: { key },
      create: { key, type: d.type, data: d.data as Prisma.InputJsonValue, isActive: d.isActive },
      update: { data: d.data as Prisma.InputJsonValue, isActive: d.isActive },
    });
    cache.clear();
    await audit(req, 'update', 'content', key);
    res.json(row);
  }),
);

/* ---------------- Admins ---------------- */
siteRouter.get(
  '/admins',
  requireRole('SUPER_ADMIN'),
  ah(async (_req, res) => {
    res.json((await prisma.admin.findMany({ orderBy: { id: 'asc' } })).map(publicAdmin));
  }),
);
siteRouter.post(
  '/admins',
  requireRole('SUPER_ADMIN'),
  ah(async (req, res) => {
    const d = parse(
      z.object({ name: z.string().trim().min(2).max(120), email: z.string().trim().toLowerCase().email(), role: z.enum(['SUPER_ADMIN', 'EDITOR']), password: passwordSchema }),
      req.body,
    );
    const row = await prisma.admin.create({ data: { name: d.name, email: d.email, role: d.role, passwordHash: await hashPassword(d.password) } });
    await audit(req, 'create', 'admin', row.id, d.email);
    res.status(201).json(publicAdmin(row));
  }),
);
siteRouter.put(
  '/admins/:id',
  requireRole('SUPER_ADMIN'),
  ah(async (req, res) => {
    const id = idParam(req);
    const me = (req as AuthedRequest).admin;
    const d = parse(
      z.object({ name: z.string().trim().min(2).max(120), role: z.enum(['SUPER_ADMIN', 'EDITOR']), isActive: z.boolean(), password: z.union([z.literal(''), passwordSchema]).optional() }),
      req.body,
    );
    if (id === me.id && (!d.isActive || d.role !== 'SUPER_ADMIN')) throw badRequest('You cannot deactivate or demote yourself');
    const data: Prisma.AdminUpdateInput = { name: d.name, role: d.role, isActive: d.isActive };
    if (d.password) {
      data.passwordHash = await hashPassword(d.password);
      data.tokenVersion = { increment: 1 };
    }
    if (!d.isActive) data.tokenVersion = { increment: 1 };
    const row = await prisma.admin.update({ where: { id }, data });
    await audit(req, 'update', 'admin', id, d.password ? 'password reset' : undefined);
    res.json(publicAdmin(row));
  }),
);
siteRouter.delete(
  '/admins/:id',
  requireRole('SUPER_ADMIN'),
  ah(async (req, res) => {
    const id = idParam(req);
    if (id === (req as AuthedRequest).admin.id) throw badRequest('You cannot delete yourself');
    await prisma.admin.delete({ where: { id } });
    await audit(req, 'delete', 'admin', id);
    res.json({ ok: true });
  }),
);

/* ---------------- Redirects & audit ---------------- */
siteRouter.get(
  '/redirects',
  ah(async (_req, res) => {
    res.json(await prisma.redirect.findMany({ orderBy: { id: 'desc' } }));
  }),
);
siteRouter.post(
  '/redirects',
  ah(async (req, res) => {
    const d = parse(z.object({ fromPath: z.string().regex(/^\/[^\s]*$/).max(255), toPath: z.string().regex(/^(\/|https?:\/\/)[^\s]*$/).max(255) }), req.body);
    const row = await prisma.redirect.upsert({ where: { fromPath: d.fromPath }, create: d, update: { toPath: d.toPath } });
    res.status(201).json(row);
  }),
);
siteRouter.delete(
  '/redirects/:id',
  ah(async (req, res) => {
    await prisma.redirect.delete({ where: { id: idParam(req) } });
    res.json({ ok: true });
  }),
);
siteRouter.get(
  '/audit',
  ah(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = 50;
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize, include: { admin: { select: { name: true, email: true } } } }),
      prisma.auditLog.count(),
    ]);
    res.json({ items, total, page, pageSize });
  }),
);
