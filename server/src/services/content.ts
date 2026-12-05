import { LANGS, type ContentBlockDTO, type Lang } from '@arka/shared';
import { prisma } from '../db';
import { cache } from '../lib/cache';
import { imageDTO, loadMediaMap } from './media';

function isI18nMap(v: unknown): v is Record<string, string> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const keys = Object.keys(v);
  return keys.length > 0 && keys.every((k) => (LANGS as readonly string[]).includes(k)) && Object.values(v).every((x) => typeof x === 'string');
}

function collectMediaIds(v: unknown, out: number[]) {
  if (Array.isArray(v)) v.forEach((x) => collectMediaIds(x, out));
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      if (k.endsWith('MediaId') && typeof x === 'number') out.push(x);
      else collectMediaIds(x, out);
    }
  }
}

/** Resolves { en, te, hi } maps to one language and "...MediaId" numbers to image objects. */
function resolve(v: unknown, lang: Lang, media: Map<number, Parameters<typeof imageDTO>[0]>): unknown {
  if (isI18nMap(v)) return (v[lang] || v.en || '').trim();
  if (Array.isArray(v)) return v.map((x) => resolve(x, lang, media));
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) {
      if (k.endsWith('MediaId')) {
        const m = typeof x === 'number' ? media.get(x) : undefined;
        out[k.replace(/MediaId$/, 'Image')] = m ? imageDTO(m, lang) : null;
      } else out[k] = resolve(x, lang, media);
    }
    return out;
  }
  return v;
}

export async function getContent(lang: Lang): Promise<Record<string, ContentBlockDTO>> {
  return cache.wrap(`content:${lang}`, 5 * 60_000, async () => {
    const blocks = await prisma.contentBlock.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
    const ids: number[] = [];
    blocks.forEach((b) => collectMediaIds(b.data, ids));
    const media = await loadMediaMap(ids);
    const out: Record<string, ContentBlockDTO> = {};
    for (const b of blocks) out[b.key] = { key: b.key, type: b.type, data: resolve(b.data, lang, media) as Record<string, unknown> };
    return out;
  });
}
