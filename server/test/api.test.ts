import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

let app: Express;
let prisma: typeof import('../src/db').prisma;

beforeAll(async () => {
  ({ prisma } = await import('../src/db'));
  const { createApp } = await import('../src/app');
  app = createApp();
});
afterAll(async () => {
  await prisma.$disconnect();
});

/** Logged-in admin agent with the CSRF token. */
async function adminAgent() {
  const agent = request.agent(app);
  const r = await agent.post('/api/v1/admin/auth/login').send({ email: 'admin@test.local', password: 'TestPassword123' });
  expect(r.status).toBe(200);
  const csrf = decodeURIComponent(
    ([] as string[])
      .concat(r.headers['set-cookie'] ?? [])
      .find((c) => c.startsWith('arka_csrf='))!
      .split(';')[0]!
      .split('=')[1]!,
  );
  return { agent, csrf };
}

describe('public API', () => {
  it('returns site data with prices hidden by default', async () => {
    const r = await request(app).get('/api/v1/site?lang=te');
    expect(r.status).toBe(200);
    expect(r.body.settings.showPrices).toBe(false);
    expect(r.body.categories).toHaveLength(5);
    expect(r.body.settings.tagline).toContain('ఆర్కా');
  });

  it('serves a product with translated, formatted specs', async () => {
    const r = await request(app).get('/api/v1/products/rnr-15048?lang=te');
    expect(r.status).toBe(200);
    expect(r.body.name).toBe('RNR 15048');
    const dur = r.body.specs.find((s: { key: string }) => s.key === 'crop_duration');
    expect(dur.display).toContain('ఖరీఫ్');
    expect(r.body.packs.every((k: { price: number | null }) => k.price === null)).toBe(true);
  });

  it('filters products by category, field and duration', async () => {
    const all = await request(app).get('/api/v1/products?category=improved-paddy');
    expect(all.body.total).toBe(12);
    const ls = await request(app).get('/api/v1/products?category=improved-paddy&f.grain_type=long_slender');
    expect(ls.body.total).toBeGreaterThan(0);
    expect(ls.body.total).toBeLessThan(12);
    const short = await request(app).get('/api/v1/products?durMax=120');
    expect(short.body.total).toBeGreaterThan(0);
    expect(short.body.total).toBeLessThan(all.body.total + 6);
    const slugs = short.body.items.map((p: { slug: string }) => p.slug);
    expect(slugs).not.toContain('rocket-369'); // 135–140 days
  });

  it('returns 404 for unknown products', async () => {
    expect((await request(app).get('/api/v1/products/nope')).status).toBe(404);
  });
});

describe('enquiries', () => {
  it('saves an enquiry and returns a WhatsApp link with the details', async () => {
    const p = await prisma.product.findUniqueOrThrow({ where: { slug: 'rocket-369' } });
    const r = await request(app)
      .post('/api/v1/enquiries')
      .send({ name: 'Ravi Kumar', phone: '+91 98765 43210', village: 'Medchal', productIds: [p.id], quantity: '10 bags', lang: 'te' });
    expect(r.status).toBe(201);
    expect(r.body.whatsappUrl).toMatch(/^https:\/\/wa\.me\/918333006413\?text=/);
    expect(decodeURIComponent(r.body.whatsappUrl)).toContain('Rocket 369');
    const saved = await prisma.enquiry.findUniqueOrThrow({ where: { id: r.body.id }, include: { products: true } });
    expect(saved.phone).toBe('9876543210');
    expect(saved.status).toBe('NEW');
    expect(saved.products).toHaveLength(1);
  });

  it('rejects invalid input', async () => {
    const r = await request(app).post('/api/v1/enquiries').send({ name: 'R', phone: '123' });
    expect(r.status).toBe(422);
  });

  it('stores honeypot submissions as spam without email', async () => {
    const r = await request(app).post('/api/v1/enquiries').send({ name: 'Bot', phone: '9876543210', website: 'x' });
    expect(r.status).toBe(201);
    const saved = await prisma.enquiry.findUniqueOrThrow({ where: { id: r.body.id } });
    expect(saved.status).toBe('SPAM');
    expect(saved.emailStatus).toBe('SKIPPED');
  });
});

describe('admin', () => {
  it('requires login', async () => {
    expect((await request(app).get('/api/v1/admin/products')).status).toBe(401);
    const bad = await request(app).post('/api/v1/admin/auth/login').send({ email: 'admin@test.local', password: 'wrong-password' });
    expect(bad.status).toBe(401);
  });

  it('rejects changes without the CSRF token', async () => {
    const { agent } = await adminAgent();
    const r = await agent.put('/api/v1/admin/settings').send({ 'prices.show': true });
    expect(r.status).toBe(403);
  });

  it('shows prices only when the admin turns them on', async () => {
    const { agent, csrf } = await adminAgent();
    const list = await agent.get('/api/v1/admin/products');
    const rocket = list.body.find((p: { slug: string }) => p.slug === 'rocket-369');
    const full = (await agent.get(`/api/v1/admin/products/${rocket.id}`)).body;
    const body = {
      categoryId: full.categoryId,
      slug: full.slug,
      name: full.name,
      tagline: full.tagline,
      accentColor: full.accentColor,
      isFeatured: full.isFeatured,
      isActive: true,
      sortOrder: full.sortOrder,
      showPrice: null,
      specs: full.specValues.map((v: { fieldId: number; data: unknown; text: unknown }) => ({ fieldId: v.fieldId, data: v.data, text: v.text })),
      images: full.images.map((i: { mediaId: number; isPrimary: boolean }) => ({ mediaId: i.mediaId, isPrimary: i.isPrimary })),
      packs: [{ quantity: 3, unit: 'KG', price: 1450, mrp: 1600, isActive: true }],
      badgeIds: full.badges.map((b: { badgeId: number }) => b.badgeId),
    };
    expect((await agent.put(`/api/v1/admin/products/${rocket.id}`).set('X-CSRF-Token', csrf).send(body)).status).toBe(200);

    let pub = await request(app).get('/api/v1/products/rocket-369');
    expect(pub.body.packs[0].price).toBeNull();

    expect((await agent.put('/api/v1/admin/settings').set('X-CSRF-Token', csrf).send({ 'prices.show': true })).status).toBe(200);
    pub = await request(app).get('/api/v1/products/rocket-369');
    expect(pub.body.packs[0].price).toBe(1450);

    await agent.put('/api/v1/admin/settings').set('X-CSRF-Token', csrf).send({ 'prices.show': false });
  });

  it('adds a 301 redirect when a product slug changes', async () => {
    const { agent, csrf } = await adminAgent();
    const p = await prisma.product.findUniqueOrThrow({ where: { slug: 'swetha-22' }, include: { specValues: true, images: true, packs: true, badges: true } });
    const body = {
      categoryId: p.categoryId,
      slug: 'swetha-22-new',
      name: p.name,
      specs: p.specValues.map((v) => ({ fieldId: v.fieldId, data: v.data, text: v.text })),
      images: p.images.map((i) => ({ mediaId: i.mediaId, isPrimary: i.isPrimary })),
      packs: p.packs.map((k) => ({ quantity: Number(k.quantity), unit: k.unit, isActive: k.isActive })),
      badgeIds: p.badges.map((b) => b.badgeId),
    };
    expect((await agent.put(`/api/v1/admin/products/${p.id}`).set('X-CSRF-Token', csrf).send(body)).status).toBe(200);
    const r = await request(app).get('/en/seeds/sesamum/swetha-22');
    expect(r.status).toBe(301);
    expect(r.headers.location).toBe('/en/seeds/sesamum/swetha-22-new');
  });

  it('exports enquiries as CSV safely', async () => {
    const { agent } = await adminAgent();
    await prisma.enquiry.create({ data: { name: '=HYPERLINK("x")', phone: '9876543210', lang: 'en' } });
    const r = await agent.get('/api/v1/admin/enquiries/export.csv');
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toContain('text/csv');
    expect(r.text).toContain(`"'=HYPERLINK(""x"")"`);
  });
});

describe('SEO', () => {
  it('robots and sitemap list all languages', async () => {
    const robots = await request(app).get('/robots.txt');
    expect(robots.text).toContain('Disallow: /admin');
    expect(robots.text).toContain('Sitemap: https://www.arkaseeds.test/sitemap.xml');
    const map = await request(app).get('/sitemap.xml');
    expect(map.text).toContain('https://www.arkaseeds.test/te/seeds/improved-paddy/rnr-15048');
    expect(map.text).toContain('hreflang="hi"');
  });
});
