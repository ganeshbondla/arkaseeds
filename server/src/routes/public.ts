import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  buildWhatsAppLink,
  buildWhatsAppText,
  enquirySchema,
  normalisePhone,
  type EnquiryResultDTO,
  type SiteDTO,
} from '@arka/shared';
import { prisma } from '../db';
import { cache } from '../lib/cache';
import { getCredit } from '../lib/credit';
import { hashIp } from '../lib/crypto';
import { ah, notFound, parse } from '../lib/http';
import { langOf } from '../lib/i18n';
import { getCatalog, queryProducts } from '../services/catalog';
import { getContent } from '../services/content';
import { sendEnquiryEmails } from '../services/mailer';
import { getSettings, publicSettings } from '../services/settings';

export const publicRouter = Router();

// Browsers may cache for a short time; the ETag changes whenever an admin saves.
publicRouter.use((req, res, next) => {
  if (req.method === 'GET') res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  next();
});

export async function buildSite(lang: ReturnType<typeof langOf>): Promise<SiteDTO> {
  return cache.wrap(`site:${lang}`, 5 * 60_000, async () => {
    const [settings, catalog, content] = await Promise.all([publicSettings(lang), getCatalog(lang), getContent(lang)]);
    return { lang, settings, categories: catalog.categories.filter((c) => c.productCount > 0), content, credit: getCredit(lang) };
  });
}

publicRouter.get(
  '/site',
  ah(async (req, res) => {
    res.json(await buildSite(langOf(req)));
  }),
);

publicRouter.get(
  '/categories',
  ah(async (req, res) => {
    const cat = await getCatalog(langOf(req));
    res.json(cat.categories);
  }),
);

publicRouter.get(
  '/categories/:slug',
  ah(async (req, res) => {
    const cat = await getCatalog(langOf(req));
    const detail = cat.categoryDetails.get(String(req.params.slug));
    if (!detail) throw notFound('Category not found');
    res.json({ category: detail, products: queryProducts(cat, { category: detail.slug }) });
  }),
);

publicRouter.get(
  '/products',
  ah(async (req, res) => {
    const cat = await getCatalog(langOf(req));
    const q = req.query as Record<string, string | string[] | undefined>;
    const filters: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(q)) {
      if (k.startsWith('f.') && v) filters[k.slice(2)] = (Array.isArray(v) ? v : String(v).split(',')).filter(Boolean);
    }
    const items = queryProducts(cat, {
      category: typeof q.category === 'string' ? q.category : undefined,
      q: typeof q.q === 'string' ? q.q.slice(0, 100) : undefined,
      featured: q.featured === '1' || q.featured === 'true',
      season: typeof q.season === 'string' ? q.season : undefined,
      durMax: q.durMax ? Number(q.durMax) || undefined : undefined,
      filters,
    });
    res.json({ items, total: items.length });
  }),
);

publicRouter.get(
  '/products/:slug',
  ah(async (req, res) => {
    const cat = await getCatalog(langOf(req));
    const p = cat.bySlug.get(String(req.params.slug));
    if (!p) throw notFound('Product not found');
    res.json(p);
  }),
);

publicRouter.get(
  '/compare',
  ah(async (req, res) => {
    const cat = await getCatalog(langOf(req));
    const slugs = String(req.query.slugs || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    const products = slugs.map((s) => cat.bySlug.get(s)).filter((p) => !!p);
    const category = products[0] ? cat.categoryDetails.get(products[0].categorySlug) : undefined;
    res.json({ products, compareFields: category?.compareFields ?? [] });
  }),
);

publicRouter.get(
  '/content',
  ah(async (req, res) => {
    res.json(await getContent(langOf(req)));
  }),
);

const enquiryLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 8,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many enquiries. Please call or WhatsApp us instead.' },
});

publicRouter.post(
  '/enquiries',
  enquiryLimiter,
  ah(async (req, res) => {
    const data = parse(enquirySchema, req.body);
    const settings = await getSettings();
    const catalog = await getCatalog(data.lang);
    const productIds = data.productIds.filter((id) => catalog.byId.has(id));
    const phone = normalisePhone(data.phone);
    const place = [data.village, data.district, data.state].filter(Boolean).join(', ');
    const productNames = productIds.map((id) => catalog.byId.get(id)!.name);

    // Honeypot filled → pretend success, store as spam
    const isSpam = !!data.website;

    const enquiry = await prisma.enquiry.create({
      data: {
        name: data.name,
        phone,
        email: data.email || null,
        village: data.village || null,
        district: data.district || null,
        state: data.state || null,
        quantity: data.quantity || null,
        message: data.message || null,
        lang: data.lang,
        sourceUrl: data.sourceUrl?.slice(0, 490) || null,
        status: isSpam ? 'SPAM' : 'NEW',
        emailStatus: isSpam ? 'SKIPPED' : 'PENDING',
        ipHash: hashIp(req.ip),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 290),
        products: { create: productIds.map((productId) => ({ productId })) },
      },
    });

    if (!isSpam) {
      // fire-and-forget: the visitor doesn't wait for SMTP; failures are retried by cron
      void sendEnquiryEmails(enquiry.id);
    }

    const text = buildWhatsAppText({
      name: data.name,
      phone,
      place,
      products: productNames,
      quantity: data.quantity,
      message: data.message,
    });
    const result: EnquiryResultDTO = {
      id: enquiry.id,
      whatsappUrl: buildWhatsAppLink(settings['contact.whatsapp'] || settings['contact.phone'], text),
    };
    res.status(201).json(result);
  }),
);
