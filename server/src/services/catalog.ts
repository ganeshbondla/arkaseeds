import {
  formatSpecValue,
  isEmptyDisplay,
  SEASON_LABELS,
  SEASONS,
  seasonsOf,
  type BadgeDTO,
  type CategoryDetail,
  type CategorySummary,
  type FieldType,
  type FilterField,
  type Lang,
  type PackDTO,
  type ProductCardDTO,
  type ProductDetailDTO,
  type SpecData,
  type SpecDisplay,
  type SpecText,
  type SpecTextMap,
} from '@arka/shared';
import { prisma, type Prisma } from '../db';
import { cache } from '../lib/cache';
import { t } from '../lib/i18n';
import { imageDTO } from './media';
import { getSettings } from './settings';

const fieldInclude = { options: { orderBy: { sortOrder: 'asc' } } } satisfies Prisma.SpecFieldInclude;

const productInclude = {
  specValues: true,
  images: { include: { media: true }, orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
  packs: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
  badges: { include: { badge: true } },
} satisfies Prisma.ProductInclude;

type RawField = Prisma.SpecFieldGetPayload<{ include: typeof fieldInclude }>;
type RawProduct = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

async function loadRaw() {
  const [categories, fields, products] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true }, include: { image: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
    prisma.specField.findMany({ where: { isActive: true }, include: fieldInclude, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
    prisma.product.findMany({
      where: { isActive: true, category: { isActive: true } },
      include: productInclude,
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    }),
  ]);
  return { categories, fields, products };
}

export interface Catalog {
  lang: Lang;
  categories: CategorySummary[];
  categoryDetails: Map<string, CategoryDetail>;
  products: ProductDetailDTO[];
  bySlug: Map<string, ProductDetailDTO>;
  byId: Map<number, ProductDetailDTO>;
}

function packLabel(quantity: number, unit: 'KG' | 'G', lang: Lang): string {
  const units = { KG: { en: 'kg', te: 'కిలో', hi: 'किलो' }, G: { en: 'g', te: 'గ్రా', hi: 'ग्राम' } };
  return `${quantity} ${units[unit][lang]}`;
}

function fieldsForCategory(fields: RawField[], categoryId: number): RawField[] {
  return fields
    .filter((f) => f.categoryId === categoryId || f.categoryId === null)
    .sort((a, b) => (a.categoryId === null ? 1 : 0) - (b.categoryId === null ? 1 : 0) || a.sortOrder - b.sortOrder);
}

function optionLabels(f: RawField, lang: Lang): Record<string, string> {
  return Object.fromEntries(f.options.map((o) => [o.key, t(o.label, lang)]));
}

function specDisplay(f: RawField, p: RawProduct, lang: Lang): SpecDisplay | null {
  const v = p.specValues.find((sv) => sv.fieldId === f.id);
  if (!v) return null;
  const textMap = (v.text || {}) as SpecTextMap;
  const text: SpecText = { ...(textMap.en || {}), ...stripEmpty(textMap[lang] || {}) };
  const display = formatSpecValue(f.type as FieldType, (v.data || {}) as SpecData, text, {
    lang,
    unitLabel: t(f.unit, lang),
    optionLabels: optionLabels(f, lang),
  });
  if (isEmptyDisplay(display)) return null;
  return { key: f.key, label: t(f.label, lang), type: f.type as FieldType, display };
}

function stripEmpty(o: SpecText): SpecText {
  const out: SpecText = {};
  if (o.text?.trim()) out.text = o.text;
  if (o.items && o.items.some((i) => i.trim())) out.items = o.items;
  if (o.qualifier?.trim()) out.qualifier = o.qualifier;
  if (o.note?.trim()) out.note = o.note;
  return out;
}

function filterValuesOf(fields: RawField[], p: RawProduct): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const f of fields) {
    if (!f.isFilterable) continue;
    const v = p.specValues.find((sv) => sv.fieldId === f.id);
    const d = (v?.data || {}) as SpecData;
    if (f.type === 'SELECT' && d.option) out[f.key] = [d.option];
    else if (f.type === 'MULTISELECT' && d.options?.length) out[f.key] = d.options;
    else if (f.type === 'SEASONS' || f.type === 'SEASON_DURATION') out[f.key] = seasonsOf(d);
  }
  return out;
}

export async function getCatalog(lang: Lang): Promise<Catalog> {
  return cache.wrap(`catalog:${lang}`, 5 * 60_000, () => buildCatalog(lang));
}

async function buildCatalog(lang: Lang): Promise<Catalog> {
  const [{ categories, fields, products }, settings] = await Promise.all([loadRaw(), getSettings()]);
  const globalShowPrices = !!settings['prices.show'];
  const catById = new Map(categories.map((c) => [c.id, c]));

  const details: ProductDetailDTO[] = [];
  for (const p of products) {
    const cat = catById.get(p.categoryId);
    if (!cat) continue;
    const catFields = fieldsForCategory(fields, cat.id);
    const specs = catFields.map((f) => specDisplay(f, p, lang)).filter((s): s is SpecDisplay => !!s);
    const showPrice = p.showPrice ?? globalShowPrices;
    const name = t(p.name, lang);
    const images = p.images.map((pi) => imageDTO(pi.media, lang, name));
    const packs: PackDTO[] = p.packs.map((pk) => ({
      id: pk.id,
      label: packLabel(Number(pk.quantity), pk.unit, lang),
      price: showPrice && pk.price !== null ? Number(pk.price) : null,
      mrp: showPrice && pk.mrp !== null ? Number(pk.mrp) : null,
    }));
    const badges: BadgeDTO[] = p.badges
      .map((b) => b.badge)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((b) => ({ key: b.key, label: t(b.label, lang), icon: b.icon }));
    const durationField = catFields.find((f) => f.type === 'SEASON_DURATION');
    const durationData = durationField ? (p.specValues.find((v) => v.fieldId === durationField.id)?.data as SpecData) : null;
    const seasonField = catFields.find((f) => f.type === 'SEASONS');
    const seasonData = seasonField ? (p.specValues.find((v) => v.fieldId === seasonField.id)?.data as SpecData) : null;
    const seasons = seasonsOf(seasonData).length ? seasonsOf(seasonData) : seasonsOf(durationData).filter((s) => s !== 'summer');

    details.push({
      id: p.id,
      slug: p.slug,
      categorySlug: cat.slug,
      categoryName: t(cat.name, lang),
      sideLabel: t(cat.sideLabel, lang),
      name,
      alias: t(p.alias, lang),
      tagline: t(p.tagline, lang),
      accentColor: p.accentColor,
      image: images[0] ?? null,
      badges,
      keyFacts: catFields
        .filter((f) => f.showOnCard)
        .map((f) => specs.find((s) => s.key === f.key))
        .filter((s): s is SpecDisplay => !!s)
        .slice(0, 3),
      packs,
      isFeatured: p.isFeatured,
      durationMin: p.durationMinDays,
      durationMax: p.durationMaxDays,
      seasons,
      filterValues: filterValuesOf(catFields, p),
      showPrice,
      shortDescription: t(p.shortDescription, lang),
      description: t(p.description, lang),
      specs,
      images,
      seoTitle: t(p.seoTitle, lang),
      seoDescription: t(p.seoDescription, lang),
      related: [],
      updatedAt: p.updatedAt.toISOString(),
    });
  }

  // related products: same category first (featured first), then other categories
  for (const d of details) {
    const same = details.filter((o) => o.id !== d.id && o.categorySlug === d.categorySlug);
    same.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    const others = details.filter((o) => o.categorySlug !== d.categorySlug && o.isFeatured);
    d.related = [...same, ...others].slice(0, 4).map(toCard);
  }

  const counts = new Map<string, number>();
  for (const d of details) counts.set(d.categorySlug, (counts.get(d.categorySlug) ?? 0) + 1);

  const summaries: CategorySummary[] = categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: t(c.name, lang),
    sideLabel: t(c.sideLabel, lang),
    description: t(c.description, lang),
    accentColor: c.accentColor,
    image: c.image ? imageDTO(c.image, lang, t(c.name, lang)) : null,
    productCount: counts.get(c.slug) ?? 0,
  }));

  const categoryDetails = new Map<string, CategoryDetail>();
  for (const c of categories) {
    const summary = summaries.find((s) => s.id === c.id)!;
    const catFields = fieldsForCategory(fields, c.id);
    const catProducts = details.filter((d) => d.categorySlug === c.slug);
    const filters: FilterField[] = catFields
      .filter((f) => f.isFilterable)
      .map((f) => {
        let options: { value: string; label: string }[] = [];
        if (f.type === 'SELECT' || f.type === 'MULTISELECT') options = f.options.map((o) => ({ value: o.key, label: t(o.label, lang) }));
        else if (f.type === 'SEASONS' || f.type === 'SEASON_DURATION')
          options = SEASONS.map((s) => ({ value: s, label: SEASON_LABELS[s][lang] }));
        return {
          key: f.key,
          label: t(f.label, lang),
          type: f.type as FieldType,
          options: options
            .map((o) => ({ ...o, count: catProducts.filter((p) => p.filterValues[f.key]?.includes(o.value)).length }))
            .filter((o) => o.count > 0),
        };
      })
      // a filter is only useful when it splits the products
      .filter((f) => f.options.length > 1 && f.options.some((o) => o.count < catProducts.length));
    categoryDetails.set(c.slug, {
      ...summary,
      seoTitle: t(c.seoTitle, lang),
      seoDescription: t(c.seoDescription, lang),
      filters,
      compareFields: catFields.filter((f) => f.isComparable).map((f) => ({ key: f.key, label: t(f.label, lang) })),
    });
  }

  return {
    lang,
    categories: summaries,
    categoryDetails,
    products: details,
    bySlug: new Map(details.map((d) => [d.slug, d])),
    byId: new Map(details.map((d) => [d.id, d])),
  };
}

export function toCard(d: ProductDetailDTO): ProductCardDTO {
  return {
    id: d.id,
    slug: d.slug,
    categorySlug: d.categorySlug,
    categoryName: d.categoryName,
    sideLabel: d.sideLabel,
    name: d.name,
    alias: d.alias,
    tagline: d.tagline,
    accentColor: d.accentColor,
    image: d.image,
    badges: d.badges,
    keyFacts: d.keyFacts,
    packs: d.packs,
    isFeatured: d.isFeatured,
    durationMin: d.durationMin,
    durationMax: d.durationMax,
    seasons: d.seasons,
    filterValues: d.filterValues,
    showPrice: d.showPrice,
  };
}

export interface ProductQuery {
  category?: string;
  q?: string;
  featured?: boolean;
  season?: string;
  durMax?: number;
  filters?: Record<string, string[]>;
}

export function queryProducts(cat: Catalog, q: ProductQuery): ProductCardDTO[] {
  const needle = q.q?.trim().toLowerCase();
  return cat.products
    .filter((p) => !q.category || p.categorySlug === q.category)
    .filter((p) => !q.featured || p.isFeatured)
    .filter((p) => !q.season || p.seasons.includes(q.season))
    .filter((p) => !q.durMax || (p.durationMin ?? 0) <= q.durMax)
    .filter((p) => Object.entries(q.filters || {}).every(([k, vals]) => !vals.length || vals.some((v) => p.filterValues[k]?.includes(v))))
    .filter((p) => {
      if (!needle) return true;
      const hay = [p.name, p.alias, p.tagline, p.categoryName, ...p.specs.map((s) => (Array.isArray(s.display) ? s.display.join(' ') : s.display))]
        .join(' ')
        .toLowerCase();
      return needle.split(/\s+/).every((w) => hay.includes(w));
    })
    .map(toCard);
}
