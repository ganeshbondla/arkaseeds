import path from 'node:path';
import mariadb from 'mariadb';
import { runMigrations } from '../src/lib/migrate';

const DB = process.env.TEST_DATABASE_URL || 'mysql://arka:arka_dev_pw@localhost:3306/arka_test';

/** Wipes the test database, applies migrations and seeds the brochure catalogue. */
export default async function setup() {
  const u = new URL(DB);
  if (!/test/i.test(u.pathname)) throw new Error(`Refusing to wipe ${u.pathname}: the test database name must contain "test"`);
  const conn = await mariadb.createConnection({
    host: u.hostname,
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.slice(1),
    allowPublicKeyRetrieval: true,
  });
  const tables: { t: string }[] = await conn.query('SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE()');
  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const { t } of tables) await conn.query(`DROP TABLE \`${t}\``);
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');
  await conn.end();

  const root = path.resolve(import.meta.dirname, '..');
  await runMigrations(DB, path.join(root, 'prisma/migrations'), () => undefined);

  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: DB,
    JWT_SECRET: 'test-secret-test-secret-test-secret-123',
    ENCRYPTION_KEY: 'test-key-test-key-test-key-test-key-123',
    UPLOADS_DIR: path.join((await import('node:os')).tmpdir(), 'arka-test-uploads'),
    SEED_ADMIN_EMAIL: 'admin@test.local',
    SEED_ADMIN_PASSWORD: 'TestPassword123',
  });
  const { runSeed } = await import('../prisma/seed/run');
  const { prisma } = await import('../src/db');
  await runSeed({ imagesDir: path.join(root, 'prisma/seed/images'), log: () => undefined });
  await prisma.$disconnect();
}
