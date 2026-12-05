import type { FieldType } from './fields';
import type { Lang } from './langs';

export interface ImageDTO {
  id: number;
  src: string;
  srcset: string;
  width: number;
  height: number;
  alt: string;
  /** dominant/placeholder colour */
  color?: string | null;
}

export interface BadgeDTO {
  key: string;
  label: string;
  icon: string;
}

export interface PackDTO {
  id: number;
  label: string;
  /** null when prices are hidden or not set */
  price: number | null;
  mrp: number | null;
}

export interface SpecDisplay {
  key: string;
  label: string;
  type: FieldType;
  display: string | string[];
}

export interface CategorySummary {
  id: number;
  slug: string;
  name: string;
  sideLabel: string;
  description: string;
  accentColor: string;
  image: ImageDTO | null;
  productCount: number;
}

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

export interface FilterField {
  key: string;
  label: string;
  type: FieldType;
  options: FilterOption[];
}

export interface CategoryDetail extends CategorySummary {
  seoTitle: string;
  seoDescription: string;
  filters: FilterField[];
  compareFields: { key: string; label: string }[];
}

export interface ProductCardDTO {
  id: number;
  slug: string;
  categorySlug: string;
  categoryName: string;
  sideLabel: string;
  name: string;
  alias: string;
  tagline: string;
  accentColor: string;
  image: ImageDTO | null;
  badges: BadgeDTO[];
  keyFacts: SpecDisplay[];
  packs: PackDTO[];
  isFeatured: boolean;
  durationMin: number | null;
  durationMax: number | null;
  seasons: string[];
  /** filterable field key -> option key(s) */
  filterValues: Record<string, string[]>;
  showPrice: boolean;
}

export interface ProductDetailDTO extends ProductCardDTO {
  shortDescription: string;
  description: string;
  specs: SpecDisplay[];
  images: ImageDTO[];
  seoTitle: string;
  seoDescription: string;
  related: ProductCardDTO[];
  updatedAt: string;
}

export interface SiteSettingsPublic {
  companyName: string;
  tagline: string;
  secondaryTagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  mapUrl: string;
  mapEmbedUrl: string;
  social: { facebook?: string; instagram?: string; youtube?: string; x?: string };
  showPrices: boolean;
  currency: string;
  gaId: string;
  logo: ImageDTO | null;
}

export interface ContentBlockDTO {
  key: string;
  type: string;
  data: Record<string, unknown>;
}

export interface CreditDTO {
  /** e.g. "Designed & developed by" */
  text: string;
  name: string;
  url: string | null;
}

export interface SiteDTO {
  lang: Lang;
  settings: SiteSettingsPublic;
  categories: CategorySummary[];
  content: Record<string, ContentBlockDTO>;
  credit: CreditDTO | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface EnquiryResultDTO {
  id: number;
  whatsappUrl: string;
}
