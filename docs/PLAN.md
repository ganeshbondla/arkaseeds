# Arka Seeds website – plan and architecture

## Goals

- Showcase website from the brochure, with the same tagline: *“Agriculture will be shine” with Arka Seeds*.
- English, Telugu, Hindi. Full SEO, fast on low-end phones and slow networks, works on all screen sizes.
- Admin can add categories, specification fields, products (all brochure details + photos), content, prices.
- Prices: admin-managed, hidden by default (global switch + per-product override).
- Enquiries: saved in admin, emailed, and WhatsApp opens with the visitor's details.
- Hosting: shared cPanel with Node.js (Passenger), MySQL/MariaDB.

## Architecture

```
Browser ──► Apache/Passenger ──► app.cjs ──► Express (dist/server.mjs)
                                   │            ├─ /api/v1/*        JSON API (public + admin)
                                   │            ├─ /uploads/*       photos (1-year cache)
                                   │            ├─ /assets/*        hashed JS/CSS/fonts (1-year cache)
                                   │            ├─ /sitemap.xml, /robots.txt
                                   │            └─ /en|te|hi/*      server-rendered HTML (SEO) + React app
                                   └─ MariaDB via Prisma 7 + mariadb driver adapter (pure JS, no engine binary)
```

- **SEO rendering**: for every public URL the server fills the React `index.html` template with the title,
  description, canonical + hreflang links, Open Graph tags, JSON-LD (Organization/LocalBusiness, Product,
  BreadcrumbList, ItemList), readable HTML for crawlers, and the page data (so React shows it with no extra request).
  The LCP image is preloaded.
- **Languages**: URLs `/en/…`, `/te/…`, `/hi/…`; `/` redirects by cookie or browser language.
  Translatable text is stored as `{ en, te, hi }` JSON; missing translations fall back to English.
- **Performance**: ~33 KB gzipped app code + 98 KB React (cached), CSS 34 KB, per-language web fonts only,
  responsive WebP images (sharp) or browser-resized images, gzip, long-term caching, admin code split off.
- **Security**: httpOnly session cookie + CSRF token, bcrypt passwords, lockout, rate limits on login and
  enquiries, honeypot, Helmet CSP, encrypted SMTP password, CSV formula-injection protection, audit log.

## Data model (Prisma)

- `Category` → `SpecField` (template; `categoryId = null` = all categories) → `SpecFieldOption`
- `Product` → `ProductSpecValue` (`data` = numbers/options/seasons, `text` = per-language text),
  `ProductImage` → `Media`, `ProductPack` (quantity, unit, price, MRP), `ProductBadge` → `Badge`
- `Enquiry` → `EnquiryProduct`; `Setting` (key/value JSON); `ContentBlock`; `Redirect`; `Admin`; `AuditLog`

Spec field types: TEXT, LONGTEXT, LIST, RANGE, SEASON_DURATION, SELECT, MULTISELECT, SEASONS, NUMBER, URL.
Display text is produced by one shared formatter used by both the server (SEO HTML) and the React app.

## Catalogue imported from the brochure

| Category | Varieties | Pack |
| --- | --- | --- |
| Improved paddy | Arka 1638, Gouri 18, Puja 36, JO D10, 3D 10, Samrat, Jai Sri Ram 01, SRI 101, Janaki Ram 01, Arka Aman Super, RNR 15048 (Telangana Sona), Sun Poorna 22 | 10 kg* |
| Hybrid paddy | Rocket 369 | 3 kg |
| Hybrid maize | Arka 3366, Arka 333, Arka 6660 | 4 kg |
| Fodder jowar | Arka Green Grass | 5 kg |
| Sesamum | Swetha 22 | 500 g |

## To confirm with Arka Seeds (seeded exactly as printed)

1. **Arka 1638, Gouri 18 and Arka Aman Super** have identical specifications in the brochure.
2. **Swetha 22**: duration is given for Kharif, but the text says “Suitable for Rabi”.
3. **JO D10 vs 3D 10** and **SRI 101 vs Jai Sri Ram 01** differ only in duration.
4. **Arka 3366** has no cultivation period line – set to Kharif & Rabi like the other maize hybrids.
5. *Pack size for improved paddy is assumed to be 10 kg (only visible on some bags).
6. Product photos are crops from the brochure (~400 px wide). Upload original bag photos for sharper images.
7. Telugu and Hindi translations were prepared for the site – please have them reviewed by the team.

All of these can be corrected in the admin panel without a developer.
