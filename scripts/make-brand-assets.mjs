// Generates favicon / app icons / default social image into client/public.
// Run once after changing the logo: node scripts/make-brand-assets.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const out = path.resolve('client/public');
await fs.mkdir(out, { recursive: true });

// Vector logo traced from the official artwork (shared with the React <LogoMark /> component)
const logo = JSON.parse(await fs.readFile(path.resolve('client/src/brand/logo.json'), 'utf8'));
const [mx, my, mw, mh] = logo.mark.viewBox;
const markPaths = logo.mark.paths.map((p) => `<path fill="${p.fill}" fill-rule="evenodd" d="${p.d}"/>`).join('');
const wordPath = (fill = logo.wordmark.fill) => `<path fill="${fill}" fill-rule="evenodd" d="${logo.wordmark.d}"/>`;
// Mark centred in a 100x100 box, `pad` units from each edge
const mark = (pad = 0) => {
  const k = (100 - 2 * pad) / Math.max(mw, mh);
  const tx = (100 - mw * k) / 2 - mx * k;
  const ty = (100 - mh * k) / 2 - my * k;
  return `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})">${markPaths}</g>`;
};

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${mark(1)}</svg>`;
await fs.writeFile(path.join(out, 'favicon.svg'), favicon);

const iconSvg = (pad) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#ffffff"/>${mark(pad)}</svg>`);
await sharp(iconSvg(3)).resize(32, 32).png().toFile(path.join(out, 'favicon-32.png'));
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
      background_color: '#ffffff',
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
  <rect x="70" y="90" width="300" height="300" rx="36" fill="#ffffff"/>
  <svg x="95" y="105" width="250" height="270" viewBox="${logo.full.viewBox.join(' ')}">${markPaths}${wordPath()}</svg>
  <svg x="430" y="190" width="600" height="80" viewBox="${logo.wordmark.viewBox.join(' ')}" preserveAspectRatio="xMinYMid meet">${wordPath('#ffffff')}</svg>
  <text x="432" y="310" font-family="Georgia, serif" font-style="italic" font-size="30" fill="#f4e7c0">“Agriculture will be shine” with Arka Seeds</text>
  <text x="72" y="500" font-family="Arial, sans-serif" font-size="30" fill="#e7efe3">Paddy · Maize · Fodder Jowar · Sesamum seeds</text>
</svg>`);
await sharp(photo).composite([{ input: overlay }]).jpeg({ quality: 82 }).toFile(path.join(out, 'og-default.jpg'));
console.log('brand assets written to client/public');
