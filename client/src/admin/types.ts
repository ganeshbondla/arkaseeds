import type { FieldType, Lang, SpecData, SpecText } from '@arka/shared';

export type I18n = Partial<Record<Lang, string>>;

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'SUPER_ADMIN' | 'EDITOR';
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface MediaVariant {
  w: number;
  h: number;
  file: string;
}

export interface MediaRow {
  id: number;
  originalName: string;
  variants: MediaVariant[];
  width: number;
  height: number;
  size: number;
  mime: string;
  color: string | null;
  alt: I18n;
  createdAt: string;
  _count?: { productImages: number; categories: number };
}

export interface FieldOption {
  id?: number;
  key: string;
  label: I18n;
  sortOrder?: number;
}

export interface SpecFieldRow {
  id: number;
  categoryId: number | null;
  key: string;
  type: FieldType;
  label: I18n;
  unit: I18n | null;
  helpText: I18n | null;
  sortOrder: number;
  isRequired: boolean;
  showOnCard: boolean;
  isFilterable: boolean;
  isComparable: boolean;
  isActive: boolean;
  options: FieldOption[];
  _count?: { values: number };
}

export interface CategoryRow {
  id: number;
  slug: string;
  name: I18n;
  sideLabel: I18n;
  description: I18n | null;
  seoTitle: I18n | null;
  seoDescription: I18n | null;
  accentColor: string;
  imageId: number | null;
  image?: MediaRow | null;
  sortOrder: number;
  isActive: boolean;
  fields?: SpecFieldRow[];
  _count?: { products: number; fields: number };
}

export interface PackRow {
  id?: number;
  quantity: number | string;
  unit: 'KG' | 'G';
  price: number | string | null;
  mrp: number | string | null;
  isActive: boolean;
}

export interface SpecValueRow {
  fieldId: number;
  data: SpecData | null;
  text: Partial<Record<Lang, SpecText>> | null;
}

export interface ProductRow {
  id: number;
  categoryId: number;
  category: { id: number; slug: string; name: I18n };
  slug: string;
  name: I18n;
  alias: I18n | null;
  tagline: I18n | null;
  shortDescription: I18n | null;
  description: I18n | null;
  seoTitle: I18n | null;
  seoDescription: I18n | null;
  accentColor: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  showPrice: boolean | null;
  durationMinDays: number | null;
  durationMaxDays: number | null;
  images: { mediaId: number; isPrimary: boolean; media: MediaRow }[];
  packs: PackRow[];
  specValues?: SpecValueRow[];
  badges?: { badgeId: number }[];
  updatedAt: string;
}

export interface BadgeRow {
  id: number;
  key: string;
  label: I18n;
  icon: string;
  sortOrder: number;
}

export type EnquiryStatus = 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED' | 'SPAM';

export interface EnquiryRow {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  village: string | null;
  district: string | null;
  state: string | null;
  quantity: string | null;
  message: string | null;
  lang: string;
  sourceUrl: string | null;
  status: EnquiryStatus;
  adminNotes: string | null;
  emailStatus: 'PENDING' | 'SENT' | 'FAILED' | 'SKIPPED';
  emailAttempts: number;
  emailError?: string | null;
  createdAt: string;
  products: { product: { id: number; name: I18n; slug: string; category?: { slug: string } } }[];
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuditRow {
  id: number;
  action: string;
  entity: string;
  entityId: string | null;
  summary: string | null;
  createdAt: string;
  admin: { name: string; email?: string } | null;
}
