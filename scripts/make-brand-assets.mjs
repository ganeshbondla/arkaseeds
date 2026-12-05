// Generates favicon / app icons / default social image into client/public.
// Run once after changing the logo: node scripts/make-brand-assets.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const out = path.resolve('client/public');
await fs.mkdir(out, { recursive: true });

const leaves = [-62, -40, -20, 0, 20, 40, 62];
const fills = ['#7cb342', '#43a047', '#2e7d32', '#1b5e20', '#2e7d32', '#43a047', '#7cb342'];
const mark = (extra = '') => `<g ${extra}>${leaves
  .map((a, i) => `<path d="M50 52 C43 40 44 22 50 8 C56 22 57 40 50 52 Z" fill="${fills[i]}" transform="rotate(${a} 50 56)"/>`)
  .join('')}<path d="M47 60 C30 58 18 66 18 78 C18 88 27 94 38 92" fill="none" stroke="#1c2a1f" stroke-width="7" stroke-linecap="round"/><path d="M53 60 C70 58 82 66 82 78 C82 88 73 94 62 92" fill="none" stroke="#1f5e2e" stroke-width="7" stroke-linecap="round"/></g>`;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${mark()}</svg>`;
await fs.writeFile(path.join(out, 'favicon.svg'), favicon);

const iconSvg = (pad) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#faf6ea"/>${mark(`transform="translate(${pad} ${pad}) scale(${(100 - 2 * pad) / 100})"`)}</svg>`);
await sharp(iconSvg(4)).resize(32, 32).png().toFile(path.join(out, 'favicon-32.png'));
await sharp(iconSvg(10)).resize(180, 180).png().toFile(path.join(out, 'apple-touch-icon.png'));
await sharp(iconSvg(10)).resize(192, 192).png().toFile(path.join(out, 'icon-192.png'));
await sharp(iconSvg(10)).resize(512, 512).png().toFile(path.join(out, 'logo-512.png'));

await fs.writeFile(
  path.join(out, 'site.webmanifest'),
  JSON.stringify(
    {
      name: 'Arka Seeds',
      short_name: 'Arka Seeds',
      start_url: '/',
      display: 'standalone',
      background_color: '#faf6ea',
      theme_color: '#1f5e2e',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/logo-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    null,
    2,
  ),
);

// Default share image 1200x630
const photo = await sharp('server/prisma/seed/images/cat-paddy.jpg').resize(1200, 630, { fit: 'cover' }).modulate({ brightness: 0.75 }).toBuffer();
const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#0b2812" stop-opacity=".95"/><stop offset=".75" stop-color="#0b2812" stop-opacity=".35"/><stop offset="1" stop-color="#0b2812" stop-opacity="0"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <rect x="70" y="150" width="150" height="150" rx="28" fill="#faf6ea"/>
  <g transform="translate(80 160) scale(1.3)">${mark()}</g>
  <text x="70" y="390" font-family="Georgia, serif" font-weight="700" font-size="86" fill="#ffffff">ARKA SEEDS</text>
  <text x="72" y="450" font-family="Georgia, serif" font-style="italic" font-size="34" fill="#f4e7c0">“Agriculture will be shine” with Arka Seeds</text>
  <text x="72" y="520" font-family="Arial, sans-serif" font-size="28" fill="#e7efe3">Paddy · Maize · Fodder Jowar · Sesamum seeds</text>
</svg>`);
await sharp(photo).composite([{ input: overlay }]).jpeg({ quality: 82 }).toFile(path.join(out, 'og-default.jpg'));
console.log('brand assets written to client/public');
