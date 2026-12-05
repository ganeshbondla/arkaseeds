import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { isLang, LANG_META, LANGS, pickText, type ImageDTO, type Lang, type ProductCardDTO, type ProductDetailDTO, type SiteDTO } from '@arka/shared';
import { config } from '../config';
import { prisma } from '../db';
import { esc, jsonForScript } from '../lib/escape';
import { getCredit } from '../lib/credit';
import { getCatalog, queryProducts, toCard } from '../services/catalog';
import { getSettings } from '../services/settings';
import { buildSite } from '../routes/public';
import { UI } from './ui-strings';

let templateCache: string | null = null;
export function loadTemplate(clientDist: string): string {
  if (templateCache && config.isProd) return templateCache;
  templateCache = fs.readFileSync(path.join(clientDist, 'index.html'), 'utf8');
  return templateCache;
}

interface PageMeta {
  status: number;
  title: string;
  description: string;
  canonicalPath: string | null; // path without lang prefix, e.g. "/seeds/improved-paddy"
  image?: string | null;
  /** largest above-the-fold image: preloaded so it starts downloading before the JavaScript runs */
  preload?: { image: ImageDTO; sizes: string } | null;
  type?: 'website' | 'product';
  noindex?: boolean;
  jsonLd: object[];
  body: string;
  initial: Record<string, unknown>;
}

const abs = (p: string) => (/^https?:\/\//.test(p) ? p : `${config.publicUrl}${p}`);
const api = (p: string, lang: Lang) => `/api/v1${p}${p.includes('?') ? '&' : '?'}lang=${lang}`;

function orgJsonLd(site: SiteDTO, geo: { lat: number | null; lng: number | null }) {
  const s = site.settings;
  const sameAs = Object.values(s.social || {}).filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'LocalBusiness'],
    '@id': `${config.publicUrl}/#organization`,
    name: s.companyName,
    slogan: s.tagline,
    url: config.publicUrl,
    logo: s.logo ? abs(s.logo.src) : `${config.publicUrl}/logo-512.png`,
    image: `${config.publicUrl}/og-default.jpg`,
    telephone: s.phone,
    email: s.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'P.No. 10, Sy. No. 711/N/2/1/1, Lingapur X Road, Near Unik School, Dabirpur (V)',
      addressLocality: 'Medchal',
      addressRegion: 'Telangana',
      postalCode: '501401',
      addressCountry: 'IN',
    },
    ...(geo.lat && geo.lng ? { geo: { '@type': 'GeoCoordinates', latitude: geo.lat, longitude: geo.lng } } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

function productLd(p: ProductDetailDTO, lang: Lang, site: SiteDTO) {
  const offers = p.packs
    .filter((k) => k.price !== null)
    .map((k) => ({
      '@type': 'Offer',
      price: k.price,
      priceCurrency: site.settings.currency || 'INR',
      availability: 'https://schema.org/InStock',
      name: k.label,
      url: abs(`/${lang}/seeds/${p.categorySlug}/${p.slug}`),
    }));
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    ...(p.alias ? { alternateName: p.alias } : {}),
    description: p.seoDescription || p.shortDescription || p.tagline || `${p.name} – ${p.categoryName}`,
    image: p.images.map((i) => abs(i.src)),
    category: p.categoryName,
    brand: { '@type': 'Brand', name: site.settings.companyName },
    manufacturer: { '@id': `${config.publicUrl}/#organization` },
    sku: p.slug,
    additionalProperty: p.specs.map((s) => ({ '@type': 'PropertyValue', name: s.label, value: Array.isArray(s.display) ? s.display.join('; ') : s.display })),
    ...(offers.length ? { offers } : {}),
  };
}

function specHtml(p: ProductDetailDTO) {
  return `<table>${p.specs
    .map((s) => `<tr><th>${esc(s.label)}</th><td>${Array.isArray(s.display) ? `<ul>${s.display.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : esc(s.display)}</td></tr>`)
    .join('')}</table>`;
}

function cardsHtml(items: ProductCardDTO[], lang: Lang) {
  return `<ul>${items
    .map(
      (p) =>
        `<li><a href="/${lang}/seeds/${esc(p.categorySlug)}/${esc(p.slug)}">${esc(p.name)}</a>${p.alias ? ` (${esc(p.alias)})` : ''} – ${esc(p.categoryName)}${
          p.keyFacts.length ? `: ${esc(p.keyFacts.map((k) => `${k.label}: ${Array.isArray(k.display) ? k.display.join(', ') : k.display}`).join(' · '))}` : ''
        }</li>`,
    )
    .join('')}</ul>`;
}

function creditHtml(site: SiteDTO): string {
  const c = site.credit;
  if (!c) return '';
  const name = c.url ? `<a href="${esc(c.url)}" rel="noopener">${esc(c.name)}</a>` : esc(c.name);
  return `<p>${esc(c.text)} ${name}</p>`;
}

function shell(site: SiteDTO, lang: Lang, inner: string) {
  const u = UI[lang];
  const nav = [
    `<a href="/${lang}">${esc(u.home)}</a>`,
    `<a href="/${lang}/seeds">${esc(u.seeds)}</a>`,
    ...site.categories.map((c) => `<a href="/${lang}/seeds/${esc(c.slug)}">${esc(c.name)}</a>`),
    `<a href="/${lang}/about">${esc(u.about)}</a>`,
    `<a href="/${lang}/contact">${esc(u.contact)}</a>`,
  ].join(' | ');
  return `<div class="ssr-content"><header><p><strong>${esc(site.settings.companyName)}</strong> – ${esc(site.settings.tagline)}</p><nav>${nav}</nav></header><main>${inner}</main><footer><p>${esc(site.settings.address)}</p><p>${esc(u.phone)}: <a href="tel:${esc(site.settings.phone.replace(/\s/g, ''))}">${esc(site.settings.phone)}</a> · ${esc(u.email)}: <a href="mailto:${esc(site.settings.email)}">${esc(site.settings.email)}</a></p>${creditHtml(site)}</footer></div>`;
}

async function buildPage(lang: Lang, rest: string[], req: Request): Promise<PageMeta> {
  const site = await buildSite(lang);
  const settings = await getSettings();
  const catalog = await getCatalog(lang);
  const u = UI[lang];
  const defaultTitle = pickText(settings['seo.defaultTitle'], lang);
  const defaultDesc = pickText(settings['seo.defaultDescription'], lang);
  const brand = site.settings.companyName;
  const initial: Record<string, unknown> = { [api('/site', lang)]: site };
  const org = orgJsonLd(site, settings['contact.geo']);
  const home = { name: u.home, path: `/${lang}` };

  const [section, a, b] = rest;

  // Home
  if (!section) {
    const featured = queryProducts(catalog, { featured: true });
    initial[api('/products?featured=1', lang)] = { items: featured, total: featured.length };
    const hero = site.content['home.hero']?.data as { title?: string; subtitle?: string; image?: ImageDTO } | undefined;
    return {
      status: 200,
      preload: hero?.image ? { image: hero.image, sizes: '100vw' } : null,
      title: defaultTitle,
      description: defaultDesc,
      canonicalPath: '',
      jsonLd: [org, { '@context': 'https://schema.org', '@type': 'WebSite', name: brand, url: config.publicUrl, inLanguage: LANG_META[lang].htmlLang }],
      body: shell(
        site,
        lang,
        `<h1>${esc(hero?.title || brand)}</h1><p>${esc(hero?.subtitle || defaultDesc)}</p><h2>${esc(u.categories)}</h2><ul>${site.categories
          .map((c) => `<li><a href="/${lang}/seeds/${esc(c.slug)}">${esc(c.name)}</a> – ${esc(c.description)}</li>`)
          .join('')}</ul><h2>${esc(u.featured)}</h2>${cardsHtml(featured, lang)}`,
      ),
      initial,
    };
  }

  if (section === 'seeds' && !a) {
    const all = queryProducts(catalog, {});
    initial[api('/products', lang)] = { items: all, total: all.length };
    return {
      status: 200,
      title: `${u.allSeeds} | ${brand}`,
      description: `${u.allSeedsDesc} ${site.categories.map((c) => c.name).join(', ')}.`,
      canonicalPath: '/seeds',
      jsonLd: [
        org,
        breadcrumbLd([home, { name: u.seeds, path: `/${lang}/seeds` }]),
        {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: all.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/${lang}/seeds/${p.categorySlug}/${p.slug}`), name: p.name })),
        },
      ],
      body: shell(site, lang, `<h1>${esc(u.allSeeds)}</h1>${cardsHtml(all, lang)}`),
      initial,
    };
  }

  if (section === 'seeds' && a && !b) {
    const cat = catalog.categoryDetails.get(a);
    if (cat && cat.productCount > 0) {
      const products = queryProducts(catalog, { category: a });
      initial[api(`/categories/${a}`, lang)] = { category: cat, products };
      return {
        status: 200,
        title: cat.seoTitle || `${cat.name} ${u.seedsWord} | ${brand}`,
        description: cat.seoDescription || cat.description || `${cat.name} – ${products.map((p) => p.name).join(', ')}`,
        canonicalPath: `/seeds/${a}`,
        image: cat.image?.src ?? products[0]?.image?.src,
        jsonLd: [
          org,
          breadcrumbLd([home, { name: u.seeds, path: `/${lang}/seeds` }, { name: cat.name, path: `/${lang}/seeds/${a}` }]),
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: cat.name,
            itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/${lang}/seeds/${a}/${p.slug}`), name: p.name })),
          },
        ],
        body: shell(site, lang, `<h1>${esc(cat.name)}</h1><p>${esc(cat.description)}</p>${cardsHtml(products, lang)}`),
        initial,
      };
    }
  }

  if (section === 'seeds' && a && b) {
    const p = catalog.bySlug.get(b);
    if (p && p.categorySlug === a) {
      initial[api(`/products/${b}`, lang)] = p;
      const desc =
        p.seoDescription ||
        p.shortDescription ||
        `${p.name}${p.alias ? ` (${p.alias})` : ''} – ${p.categoryName}. ${p.specs
          .slice(0, 4)
          .map((s) => `${s.label}: ${Array.isArray(s.display) ? s.display.join(', ') : s.display}`)
          .join('. ')}`;
      return {
        status: 200,
        title: p.seoTitle || `${p.name}${p.alias ? ` (${p.alias})` : ''} – ${p.categoryName} ${u.seedsWord} | ${brand}`,
        description: desc.slice(0, 300),
        canonicalPath: `/seeds/${a}/${b}`,
        image: p.image?.src,
        preload: p.images[0] ? { image: p.images[0], sizes: '(max-width: 992px) 90vw, 40vw' } : null,
        type: 'product',
        jsonLd: [
          org,
          breadcrumbLd([home, { name: u.seeds, path: `/${lang}/seeds` }, { name: p.categoryName, path: `/${lang}/seeds/${a}` }, { name: p.name, path: `/${lang}/seeds/${a}/${b}` }]),
          productLd(p, lang, site),
        ],
        body: shell(
          site,
          lang,
          `<article><h1>${esc(p.name)}</h1>${p.alias ? `<p>${esc(p.alias)}</p>` : ''}<p>${esc(p.categoryName)}</p>${p.tagline ? `<p>${esc(p.tagline)}</p>` : ''}${
            p.image ? `<img src="${esc(p.image.src)}" alt="${esc(p.image.alt)}" width="${p.image.width}" height="${p.image.height}">` : ''
          }${p.shortDescription ? `<p>${esc(p.shortDescription)}</p>` : ''}<h2>${esc(u.specification)}</h2>${specHtml(p)}<p>${esc(u.packs)}: ${esc(
            p.packs.map((k) => k.label).join(', '),
          )}</p></article><h2>${esc(u.related)}</h2>${cardsHtml(p.related, lang)}`,
        ),
        initial,
      };
    }
  }

  if (section === 'about' && !a) {
    const about = site.content['about.page']?.data as { title?: string; intro?: string } | undefined;
    return {
      status: 200,
      title: `${about?.title || u.about} | ${brand}`,
      description: (about?.intro || defaultDesc).slice(0, 300),
      canonicalPath: '/about',
      jsonLd: [org, breadcrumbLd([home, { name: u.about, path: `/${lang}/about` }])],
      body: shell(site, lang, `<h1>${esc(about?.title || u.about)}</h1><p>${esc(about?.intro || '')}</p>`),
      initial,
    };
  }

  if (section === 'contact' && !a) {
    return {
      status: 200,
      title: `${u.contact} | ${brand}`,
      description: `${u.contactDesc} ${site.settings.phone} · ${site.settings.email} · ${site.settings.address}`.slice(0, 300),
      canonicalPath: '/contact',
      jsonLd: [org, breadcrumbLd([home, { name: u.contact, path: `/${lang}/contact` }])],
      body: shell(site, lang, `<h1>${esc(u.contact)}</h1><address>${esc(site.settings.address)}</address>`),
      initial,
    };
  }

  if (section === 'compare' && !a) {
    return {
      status: 200,
      title: `${u.compare} | ${brand}`,
      description: u.compareDesc,
      canonicalPath: '/compare',
      noindex: !!req.query.p,
      jsonLd: [org],
      body: shell(site, lang, `<h1>${esc(u.compare)}</h1>`),
      initial,
    };
  }

  return {
    status: 404,
    title: `${u.notFound} | ${brand}`,
    description: defaultDesc,
    canonicalPath: null,
    noindex: true,
    jsonLd: [],
    body: shell(site, lang, `<h1>${esc(u.notFound)}</h1><p><a href="/${lang}/seeds">${esc(u.seeds)}</a></p>`),
    initial,
  };
}

function headHtml(meta: PageMeta, lang: Lang, settings: Awaited<ReturnType<typeof getSettings>>): string {
  const url = meta.canonicalPath !== null ? `${config.publicUrl}/${lang}${meta.canonicalPath}` : null;
  const image = abs(meta.image || '/og-default.jpg');
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}">`,
    meta.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">',
    url ? `<link rel="canonical" href="${esc(url)}">` : '',
    meta.preload?.image.src
      ? `<link rel="preload" as="image" href="${esc(meta.preload.image.src)}"${meta.preload.image.srcset ? ` imagesrcset="${esc(meta.preload.image.srcset)}" imagesizes="${esc(meta.preload.sizes)}"` : ''} fetchpriority="high">`
      : '',
    ...(meta.canonicalPath !== null && !meta.noindex
      ? [
          ...LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${esc(`${config.publicUrl}/${l}${meta.canonicalPath}`)}">`),
          `<link rel="alternate" hreflang="x-default" href="${esc(`${config.publicUrl}/en${meta.canonicalPath}`)}">`,
        ]
      : []),
    getCredit(lang) ? `<meta name="designer" content="${esc(getCredit(lang)!.name)}">` : '',
    getCredit(lang) ? '<link rel="author" href="/humans.txt">' : '',
    `<meta property="og:site_name" content="${esc(settings['company.name'])}">`,
    `<meta property="og:type" content="${meta.type === 'product' ? 'product' : 'website'}">`,
    `<meta property="og:title" content="${esc(meta.title)}">`,
    `<meta property="og:description" content="${esc(meta.description)}">`,
    url ? `<meta property="og:url" content="${esc(url)}">` : '',
    `<meta property="og:image" content="${esc(image)}">`,
    `<meta property="og:locale" content="${LANG_META[lang].ogLocale}">`,
    ...LANGS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${LANG_META[l].ogLocale}">`),
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(meta.title)}">`,
    `<meta name="twitter:description" content="${esc(meta.description)}">`,
    `<meta name="twitter:image" content="${esc(image)}">`,
    settings['seo.gscVerification'] ? `<meta name="google-site-verification" content="${esc(settings['seo.gscVerification'])}">` : '',
    ...meta.jsonLd.map((j) => `<script type="application/ld+json">${jsonForScript(j)}</script>`),
  ];
  return tags.filter(Boolean).join('\n    ');
}

export function preferredLang(req: Request): Lang {
  const cookie = req.cookies?.lang;
  if (isLang(cookie)) return cookie;
  const accept = String(req.headers['accept-language'] || '').toLowerCase();
  const parts = accept.split(',').map((p) => p.split(';')[0]!.trim().slice(0, 2));
  for (const p of parts) if (isLang(p)) return p;
  return 'en';
}

export async function renderPage(req: Request, res: Response, clientDist: string) {
  const parts = req.path.split('/').filter(Boolean);

  const redirect = await prisma.redirect.findUnique({ where: { fromPath: req.path.replace(/\/+$/, '') || '/' } }).catch(() => null);
  if (redirect) {
    void prisma.redirect.update({ where: { id: redirect.id }, data: { hits: { increment: 1 } } }).catch(() => undefined);
    res.redirect(redirect.code === 302 ? 302 : 301, redirect.toPath);
    return;
  }

  if (parts.length === 0) {
    res.setHeader('Vary', 'Accept-Language, Cookie');
    res.redirect(302, `/${preferredLang(req)}`);
    return;
  }

  const template = loadTemplate(clientDist);

  // Admin panel: no SEO, never indexed
  if (parts[0] === 'admin') {
    const html = template
      .replace('<html lang="en">', '<html lang="en">')
      .replace('<!--app-head-->', '<title>Admin | Arka Seeds</title>\n    <meta name="robots" content="noindex, nofollow">')
      .replace('<!--app-html-->', '')
      .replace('<!--app-data-->', '');
    res.setHeader('Cache-Control', 'no-store');
    res.type('html').send(html);
    return;
  }

  const first = parts[0]!;
  if (!isLang(first)) {
    // Old or language-less URL like /seeds/... → add the preferred language
    const known = ['seeds', 'about', 'contact', 'compare'];
    if (known.includes(first)) {
      res.redirect(301, `/${preferredLang(req)}${req.path}`);
      return;
    }
  }
  const lang: Lang = isLang(first) ? first : preferredLang(req);
  const rest = isLang(first) ? parts.slice(1) : ['__notfound__'];

  const [meta, settings] = await Promise.all([buildPage(lang, rest, req), getSettings()]);
  const html = template
    .replace('<html lang="en">', `<html lang="${LANG_META[lang].htmlLang}">`)
    .replace('<!--app-head-->', headHtml(meta, lang, settings))
    .replace('<!--app-html-->', meta.body)
    .replace('<!--app-data-->', `<script>window.__INITIAL__=${jsonForScript(meta.initial)}</script>`);

  res.status(meta.status);
  res.setHeader('Content-Language', LANG_META[lang].htmlLang);
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.type('html').send(html);
}

export async function sitemapXml(): Promise<string> {
  const catalogs = await Promise.all(LANGS.map((l) => getCatalog(l)));
  const en = catalogs[0]!;
  const entries: { path: string; lastmod?: string; images?: string[]; priority: string }[] = [
    { path: '', priority: '1.0' },
    { path: '/seeds', priority: '0.9' },
    ...en.categories.filter((c) => c.productCount > 0).map((c) => ({ path: `/seeds/${c.slug}`, priority: '0.8' })),
    ...en.products.map((p) => ({
      path: `/seeds/${p.categorySlug}/${p.slug}`,
      lastmod: p.updatedAt.slice(0, 10),
      images: p.images.map((i) => abs(i.src)),
      priority: '0.7',
    })),
    { path: '/about', priority: '0.5' },
    { path: '/contact', priority: '0.6' },
  ];
  const urls = entries.flatMap((e) =>
    LANGS.map(
      (l) => `  <url>
    <loc>${esc(`${config.publicUrl}/${l}${e.path}`)}</loc>${e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : ''}
    <priority>${e.priority}</priority>
${LANGS.map((x) => `    <xhtml:link rel="alternate" hreflang="${x}" href="${esc(`${config.publicUrl}/${x}${e.path}`)}"/>`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(`${config.publicUrl}/en${e.path}`)}"/>${(e.images || [])
        .map((i) => `\n    <image:image><image:loc>${esc(i)}</image:loc></image:image>`)
        .join('')}
  </url>`,
    ),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>
`;
}

export function robotsTxt(): string {
  return `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /*/compare?

Sitemap: ${config.publicUrl}/sitemap.xml
`;
}

export { toCard };
