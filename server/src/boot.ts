/**
 * Production entry (bundled to dist/server.mjs, started by app.cjs on cPanel).
 * 1. applies pending database migrations
 * 2. on an empty database, seeds the brochure catalogue (and the first admin from SEED_ADMIN_*)
 * 3. starts the web server
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config';
import { runMigrations } from './lib/migrate';

const root = process.env.APP_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const flag = (name: string, def: boolean) => (process.env[name] === undefined ? def : !['0', 'false', 'no', 'off'].includes(String(process.env[name]).toLowerCase()));

async function start() {
  if (flag('AUTO_MIGRATE', true)) {
    const n = await runMigrations(config.DATABASE_URL, process.env.MIGRATIONS_DIR || path.join(root, 'prisma/migrations'));
    if (n) console.log(`[arka] ${n} migration(s) applied`);
  }
  const { prisma } = await import('./db');
  if (flag('AUTO_SEED', true) && (await prisma.category.count()) === 0) {
    const { runSeed } = await import('../prisma/seed/run');
    await runSeed({ imagesDir: process.env.SEED_IMAGES_DIR || path.join(root, 'prisma/seed/images'), log: (m) => console.log(`[seed] ${m}`) });
  } else if (flag('AUTO_SEED', true) && (await prisma.admin.count()) === 0 && process.env.SEED_ADMIN_EMAIL) {
    const { runSeed } = await import('../prisma/seed/run');
    await runSeed({ imagesDir: path.join(root, 'prisma/seed/images'), log: (m) => console.log(`[seed] ${m}`) });
  }
  if (flag('AUTO_SEED', true)) {
    // Newer brochure photos shipped with this release replace the older ones (admin uploads are kept)
    const { refreshBrochureImages } = await import('../prisma/seed/run');
    await refreshBrochureImages({ imagesDir: process.env.SEED_IMAGES_DIR || path.join(root, 'prisma/seed/images'), log: (m) => console.log(`[seed] ${m}`) }).catch((e) =>
      console.error('[seed] photo update skipped:', e),
    );
  }
  const { createApp } = await import('./app');
  const app = createApp();
  const port = process.env.PORT || config.PORT;
  app.listen(port, () => console.log(`[arka] server listening on ${port} (${config.NODE_ENV})`));
}

start().catch((e) => {
  console.error('[arka] failed to start:', e);
  process.exit(1);
});
