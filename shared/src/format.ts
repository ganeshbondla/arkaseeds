import type { Lang } from './langs';
import { COMMON_WORDS, SEASON_LABELS, SEASONS, type FieldType, type MinMax, type SpecData, type SpecText } from './fields';

export interface FormatContext {
  lang: Lang;
  unitLabel?: string;
  /** option key -> translated label */
  optionLabels?: Record<string, string>;
}

const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function formatRange(r: MinMax | null | undefined): string {
  if (!r) return '';
  const { min, max } = r;
  const hasMin = min !== null && min !== undefined && !Number.isNaN(min);
  const hasMax = max !== null && max !== undefined && !Number.isNaN(max);
  if (hasMin && hasMax) return min === max ? nf.format(min!) : `${nf.format(min!)}–${nf.format(max!)}`;
  if (hasMin) return `${nf.format(min!)}+`;
  if (hasMax) return `≤ ${nf.format(max!)}`;
  return '';
}

function join(parts: (string | undefined | null | false)[], sep = ' '): string {
  return parts.filter((p): p is string => typeof p === 'string' && p.trim() !== '').join(sep).trim();
}

function isMinMax(v: unknown): v is MinMax {
  return !!v && typeof v === 'object' && ('min' in (v as object) || 'max' in (v as object));
}

/**
 * Formats a spec value into display text (string) or bullet items (string[]).
 * Shared by the React client and the server-side SEO renderer so both show the same thing.
 */
export function formatSpecValue(
  type: FieldType,
  data: SpecData | null | undefined,
  text: SpecText | null | undefined,
  ctx: FormatContext,
): string | string[] {
  const d = data || {};
  const t = text || {};
  const unit = ctx.unitLabel || '';
  switch (type) {
    case 'TEXT':
    case 'LONGTEXT':
      return (t.text || '').trim();
    case 'LIST':
      return (t.items || []).map((s) => s.trim()).filter(Boolean);
    case 'RANGE': {
      const r = formatRange(d);
      if (!r && !t.qualifier) return t.note || '';
      return join([t.qualifier, r && join([r, unit]), t.note && `(${t.note})`]);
    }
    case 'NUMBER': {
      const v = d.value;
      return v === null || v === undefined ? '' : join([t.qualifier, nf.format(v), unit, t.note]);
    }
    case 'SEASON_DURATION': {
      const daysWord = unit || COMMON_WORDS.days[ctx.lang];
      const all = formatRange(d.all || undefined);
      const parts: string[] = [];
      if (all) parts.push(`${all} ${daysWord}`);
      for (const s of SEASONS) {
        const v = d[s];
        if (isMinMax(v)) {
          const r = formatRange(v);
          if (r) parts.push(`${SEASON_LABELS[s][ctx.lang]}: ${r} ${daysWord}`);
        }
      }
      const out = parts.join(' · ');
      return join([t.qualifier, out, t.note && `(${t.note})`]);
    }
    case 'SEASONS': {
      const on = SEASONS.filter((s) => d[s] === true).map((s) => SEASON_LABELS[s][ctx.lang]);
      const seasons = on.length ? on.join(` ${COMMON_WORDS.and[ctx.lang]} `) : '';
      return join([seasons, t.note], seasons && t.note ? ' · ' : ' ');
    }
    case 'SELECT':
      return d.option ? ctx.optionLabels?.[d.option] || d.option : '';
    case 'MULTISELECT':
      return (d.options || []).map((o) => ctx.optionLabels?.[o] || o).join(', ');
    case 'URL':
      return d.url || '';
    default:
      return '';
  }
}

export function isEmptyDisplay(v: string | string[]): boolean {
  return Array.isArray(v) ? v.length === 0 : v.trim() === '';
}

/** Overall min/max days of a SEASON_DURATION value (used for filters and sorting). */
export function durationBounds(d: SpecData | null | undefined): { min: number | null; max: number | null } {
  if (!d) return { min: null, max: null };
  const ranges = [d.all, d.kharif, d.rabi, d.summer].filter(isMinMax) as MinMax[];
  const nums = ranges.flatMap((r) => [r.min, r.max]).filter((n): n is number => typeof n === 'number');
  if (!nums.length) return { min: null, max: null };
  return { min: Math.min(...nums), max: Math.max(...nums) };
}

/** Which seasons a product suits, from SEASONS or SEASON_DURATION data. */
export function seasonsOf(d: SpecData | null | undefined): string[] {
  if (!d) return [];
  return SEASONS.filter((s) => d[s] === true || isMinMax(d[s]));
}
