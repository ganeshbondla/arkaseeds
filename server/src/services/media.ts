import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { slugify, type ImageDTO, type Lang } from '@arka/shared';
import { prisma, type Media } from '../db';
import { config } from '../config';
import { badRequest } from '../lib/http';
import { t } from '../lib/i18n';

export const IMAGE_WIDTHS = [320, 640, 960, 1400];
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export interface Variant {
  w: number;
  h: number;
  file: string;
}

type SharpFn = typeof import('sharp').default;
let sharpLoader: Promise<SharpFn | null> | null = null;

/** sharp is optional: some shared hosts cannot run it. Then the admin panel resizes images in the browser. */
export function loadSharp(): Promise<SharpFn | null> {
  if (!sharpLoader) {
    sharpLoader = import('sharp')
      .then((m) => ((m as unknown as { default: SharpFn }).default ?? (m as unknown as SharpFn)))
      .catch(() => null);
  }
  return sharpLoader;
}

export async function imageProcessingAvailable(): Promise<boolean> {
  return !!(await loadSharp());
}

export function mediaUrl(file: string): string {
  return `/uploads/${file}`;
}

export function imageDTO(m: Media, lang: Lang, fallbackAlt = ''): ImageDTO {
  const variants = ((m.variants as unknown as Variant[]) || []).slice().sort((a, b) => a.w - b.w);
  const main = variants.find((v) => v.w >= 640) ?? variants[variants.length - 1];
  return {
    id: m.id,
    src: main ? mediaUrl(main.file) : '',
    srcset: variants.map((v) => `${mediaUrl(v.file)} ${v.w}w`).join(', '),
    width: main?.w ?? m.width,
    height: main?.h ?? m.height,
    alt: t(m.alt, lang) || fallbackAlt,
    color: m.color,
  };
}

export async function loadMediaMap(ids: number[]): Promise<Map<number, Media>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map();
  const rows = await prisma.media.findMany({ where: { id: { in: unique } } });
  return new Map(rows.map((r) => [r.id, r]));
}

function detectType(buf: Buffer): 'jpeg' | 'png' | 'webp' | 'gif' | 'avif' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  if (buf.subarray(0, 3).toString('ascii') === 'GIF') return 'gif';
  if (buf.subarray(4, 12).toString('ascii').startsWith('ftypavi')) return 'avif';
  return null;
}

/** Reads width/height from the image header (fallback when sharp is not installed). */
export function readImageSize(buf: Buffer, kind: ReturnType<typeof detectType>): { width: number; height: number } | null {
  try {
    if (kind === 'png') return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    if (kind === 'gif') return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    if (kind === 'webp') {
      const chunk = buf.subarray(12, 16).toString('ascii');
      if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
      if (chunk === 'VP8L') {
        const b = buf.readUInt32LE(21);
        return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
      }
      if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    }
    if (kind === 'jpeg') {
      let i = 2;
      while (i < buf.length) {
        if (buf[i] !== 0xff) return null;
        const marker = buf[i + 1]!;
        const len = buf.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
        i += 2 + len;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export interface ProcessOptions {
  originalName: string;
  folder: string;
  alt?: Record<string, string>;
  /** sent by the browser when it already resized the image (no sharp on the server) */
  clientWidth?: number;
  clientHeight?: number;
}

/** Saves an uploaded image as responsive WebP variants and returns the Media row. */
export async function processAndStore(buf: Buffer, opts: ProcessOptions): Promise<Media> {
  const kind = detectType(buf);
  if (!kind) throw badRequest('Only JPEG, PNG, WebP or GIF images are allowed');
  if (buf.length > MAX_UPLOAD_BYTES) throw badRequest('Image is larger than 8 MB');

  const now = new Date();
  const folder = `${slugify(opts.folder) || 'misc'}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  const base = `${slugify(path.parse(opts.originalName).name) || 'image'}-${crypto.randomBytes(3).toString('hex')}`;
  const dir = path.join(config.uploadsDir, folder);
  await fs.mkdir(dir, { recursive: true });

  const sharp = await loadSharp();
  const variants: Variant[] = [];
  let width = 0;
  let height = 0;
  let color: string | null = null;

  if (sharp) {
    const img = sharp(buf, { failOn: 'error' }).rotate();
    const meta = await img.metadata();
    const oriented = (meta.orientation ?? 1) >= 5;
    width = (oriented ? meta.height : meta.width) ?? 0;
    height = (oriented ? meta.width : meta.height) ?? 0;
    if (!width || !height) throw badRequest('Could not read image size');
    const widths = IMAGE_WIDTHS.filter((w) => w < width);
    if (widths.length < IMAGE_WIDTHS.length) widths.push(Math.min(width, IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1]!));
    for (const w of [...new Set(widths)]) {
      const file = `${folder}/${base}-${w}.webp`;
      const info = await sharp(buf).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80, effort: 4 }).toFile(path.join(config.uploadsDir, file));
      variants.push({ w: info.width, h: info.height, file });
    }
    try {
      const { dominant } = await sharp(buf).stats();
      color = `#${[dominant.r, dominant.g, dominant.b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
    } catch {
      color = null;
    }
  } else {
    // No sharp: store the (browser-resized) file as-is.
    width = Math.round(opts.clientWidth || 0);
    height = Math.round(opts.clientHeight || 0);
    if (!width || !height) {
      const size = readImageSize(buf, kind);
      width = size?.width ?? 0;
      height = size?.height ?? 0;
    }
    if (!width || !height) throw badRequest('Image size missing (browser resize required on this server)');
    const ext = kind === 'jpeg' ? 'jpg' : kind;
    const file = `${folder}/${base}-${width}.${ext}`;
    await fs.writeFile(path.join(config.uploadsDir, file), buf);
    variants.push({ w: width, h: height, file });
  }

  return prisma.media.create({
    data: {
      originalName: opts.originalName.slice(0, 250),
      basePath: `${folder}/${base}`,
      variants: variants as unknown as object,
      width,
      height,
      size: buf.length,
      mime: sharp ? 'image/webp' : `image/${kind}`,
      color,
      alt: opts.alt ?? {},
    },
  });
}

export async function deleteMediaFiles(m: Media): Promise<void> {
  for (const v of (m.variants as unknown as Variant[]) || []) {
    await fs.rm(path.join(config.uploadsDir, v.file), { force: true }).catch(() => undefined);
  }
}
