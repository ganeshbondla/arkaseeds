/**
 * Seeds the database with the brochure catalogue.
 * Safe to run more than once: existing categories/products/content are left unchanged
 * (so admin edits are never overwritten). Use --reset-catalog to rebuild products from the brochure.
 *
 *   npm run db:seed
 *   SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='...' npm run db:seed
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prisma } from '../../src/db';
import { runSeed } from './run';

const here = path.dirname(fileURLToPath(import.meta.url));

runSeed({ imagesDir: process.env.SEED_IMAGES_DIR || path.join(here, 'images'), reset: process.argv.includes('--reset-catalog') })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
