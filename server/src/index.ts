import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app';
import { config } from './config';

async function start() {
  // Development: pick up newer brochure photos from prisma/seed/images (admin uploads are kept)
  if (!config.isTest) {
    const { refreshBrochureImages } = await import('../prisma/seed/run');
    const imagesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../prisma/seed/images');
    await refreshBrochureImages({ imagesDir }).catch((e) => console.error('[seed] photo update skipped:', e));
  }
  const app = createApp();
  // On cPanel, Passenger provides the port/socket; locally PORT is used.
  const port = process.env.PORT || config.PORT;
  app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`[arka] server listening on ${port} (${config.NODE_ENV})`);
  });
}

void start();
