/**
 * Maintenance commands for the server (bundled to dist/cli.mjs).
 *
 *   node dist/cli.mjs migrate
 *   node dist/cli.mjs seed [--reset-catalog]
 *   node dist/cli.mjs create-admin <email> <password> [name]
 *   node dist/cli.mjs reset-password <email> <new-password>
 *   node dist/cli.mjs retry-emails
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config';
import { runMigrations } from './lib/migrate';

const root = process.env.APP_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, ...args] = process.argv.slice(2);

async function main() {
  switch (cmd) {
    case 'migrate': {
      const n = await runMigrations(config.DATABASE_URL, process.env.MIGRATIONS_DIR || path.join(root, 'prisma/migrations'));
      console.log(n ? `${n} migration(s) applied` : 'Database is up to date');
      return;
    }
    case 'seed': {
      const { runSeed } = await import('../prisma/seed/run');
      await runSeed({ imagesDir: process.env.SEED_IMAGES_DIR || path.join(root, 'prisma/seed/images'), reset: args.includes('--reset-catalog') });
      return;
    }
    case 'create-admin':
    case 'reset-password': {
      const [email, password, ...name] = args;
      if (!email || !password) throw new Error(`Usage: ${cmd} <email> <password>${cmd === 'create-admin' ? ' [name]' : ''}`);
      if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) throw new Error('Password: at least 10 characters with letters and numbers');
      const { prisma } = await import('./db');
      const { hashPassword } = await import('./lib/auth');
      const passwordHash = await hashPassword(password);
      const e = email.trim().toLowerCase();
      if (cmd === 'reset-password') {
        await prisma.admin.update({ where: { email: e }, data: { passwordHash, failedLogins: 0, lockedUntil: null, isActive: true, tokenVersion: { increment: 1 } } });
        console.log(`Password reset for ${e}`);
      } else {
        await prisma.admin.create({ data: { email: e, name: name.join(' ') || 'Administrator', role: 'SUPER_ADMIN', passwordHash } });
        console.log(`Super admin ${e} created`);
      }
      return;
    }
    case 'retry-emails': {
      const { retryPendingEmails } = await import('./services/mailer');
      console.log(await retryPendingEmails());
      return;
    }
    default:
      console.log('Commands: migrate | seed [--reset-catalog] | create-admin <email> <password> [name] | reset-password <email> <password> | retry-emails');
  }
}

main()
  .then(async () => {
    const { prisma } = await import('./db');
    await prisma.$disconnect();
  })
  .catch((e) => {
    console.error((e as Error).message || e);
    process.exit(1);
  });
