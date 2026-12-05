import type { Lang } from './langs';

export const FIELD_TYPES = [
  'TEXT',
  'LONGTEXT',
  'LIST',
  'RANGE',
  'SEASON_DURATION',
  'SELECT',
  'MULTISELECT',
  'SEASONS',
  'NUMBER',
  'URL',
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const FIELD_TYPE_INFO: Record<FieldType, { label: string; help: string; translatable: boolean }> = {
  TEXT: { label: 'Short text', help: 'One line, e.g. "Dark green broad leaves"', translatable: true },
  LONGTEXT: { label: 'Paragraph', help: 'A longer description', translatable: true },
  LIST: { label: 'Bullet list', help: 'One point per line', translatable: true },
  RANGE: { label: 'Number range', help: 'Min–max with unit, e.g. Medium 95–100 cm', translatable: false },
  SEASON_DURATION: { label: 'Duration by season', help: 'Days for all seasons, or separately for Kharif / Rabi', translatable: false },
  SELECT: { label: 'Single choice', help: 'Pick one option from a list', translatable: false },
  MULTISELECT: { label: 'Multiple choice', help: 'Pick several options', translatable: false },
  SEASONS: { label: 'Seasons', help: 'Kharif / Rabi / Summer checkboxes with a note', translatable: false },
  NUMBER: { label: 'Number', help: 'A single number with unit', translatable: false },
  URL: { label: 'Link', help: 'A web link, e.g. a video or leaflet', translatable: false },
};

export const SEASONS = ['kharif', 'rabi', 'summer'] as const;
export type Season = (typeof SEASONS)[number];

export interface MinMax {
  min?: number | null;
  max?: number | null;
}

/** Language-neutral part of a spec value, stored in ProductSpecValue.data */
export interface SpecData {
  min?: number | null;
  max?: number | null;
  value?: number | null;
  all?: MinMax | null;
  kharif?: MinMax | boolean | null;
  rabi?: MinMax | boolean | null;
  summer?: MinMax | boolean | null;
  option?: string | null;
  options?: string[] | null;
  url?: string | null;
}

/** Per-language part of a spec value, stored in ProductSpecValue.text[lang] */
export interface SpecText {
  text?: string;
  items?: string[];
  qualifier?: string;
  note?: string;
}

export type SpecTextMap = Partial<Record<Lang, SpecText>>;

export const SEASON_LABELS: Record<Season, Record<Lang, string>> = {
  kharif: { en: 'Kharif', te: 'ఖరీఫ్', hi: 'खरीफ' },
  rabi: { en: 'Rabi', te: 'రబీ', hi: 'रबी' },
  summer: { en: 'Summer', te: 'వేసవి', hi: 'ग्रीष्म' },
};

export const COMMON_WORDS: Record<string, Record<Lang, string>> = {
  and: { en: '&', te: 'మరియు', hi: 'और' },
  days: { en: 'days', te: 'రోజులు', hi: 'दिन' },
};
