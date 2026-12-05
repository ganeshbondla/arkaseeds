import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import mariadb from 'mariadb';

/**
 * Applies pending Prisma migrations (prisma/migrations/<name>/migration.sql) without the Prisma CLI,
 * so it works on shared hosting. Uses Prisma's own `_prisma_migrations` table and checksums,
 * so `prisma migrate deploy` and this runner can be used interchangeably.
 */
export async function runMigrations(databaseUrl: string, migrationsDir: string, log: (m: string) => void = console.log): Promise<number> {
  const u = new URL(databaseUrl);
  const conn = await mariadb.createConnection({
    host: u.hostname,
    port: u.port ? Number(u.port) : 3306,
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.replace(/^\//, ''),
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
  });
  try {
    // Only one process migrates at a time (Passenger may start several).
    const [lock] = await conn.query("SELECT GET_LOCK('arka_migrate', 60) AS l");
    if (Number(lock.l) !== 1) throw new Error('Could not get the migration lock');
    await conn.query(`CREATE TABLE IF NOT EXISTS \`_prisma_migrations\` (
      \`id\` VARCHAR(36) PRIMARY KEY NOT NULL,
      \`checksum\` VARCHAR(64) NOT NULL,
      \`finished_at\` DATETIME(3),
      \`migration_name\` VARCHAR(255) NOT NULL,
      \`logs\` TEXT,
      \`rolled_back_at\` DATETIME(3),
      \`started_at\` DATETIME(3) NOT NULL DEFAULT current_timestamp(3),
      \`applied_steps_count\` INTEGER UNSIGNED NOT NULL DEFAULT 0
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);

    const rows: { migration_name: string; checksum: string; finished_at: Date | null; rolled_back_at: Date | null }[] = await conn.query(
      'SELECT migration_name, checksum, finished_at, rolled_back_at FROM `_prisma_migrations`',
    );
    const failed = rows.find((r) => !r.finished_at && !r.rolled_back_at);
    if (failed) throw new Error(`Migration ${failed.migration_name} failed earlier. Fix the database, then delete its row from _prisma_migrations.`);
    const done = new Map(rows.filter((r) => r.finished_at).map((r) => [r.migration_name, r.checksum]));

    const names = (await fs.readdir(migrationsDir, { withFileTypes: true }))
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
    let applied = 0;
    for (const name of names) {
      const sql = await fs.readFile(path.join(migrationsDir, name, 'migration.sql'), 'utf8').catch(() => null);
      if (sql === null) continue;
      const checksum = crypto.createHash('sha256').update(sql).digest('hex');
      if (done.has(name)) {
        if (done.get(name) !== checksum) log(`[migrate] warning: ${name} was changed after it was applied`);
        continue;
      }
      const id = crypto.randomUUID();
      await conn.query('INSERT INTO `_prisma_migrations` (id, checksum, migration_name, started_at, applied_steps_count) VALUES (?, ?, ?, NOW(3), 0)', [id, checksum, name]);
      try {
        await conn.query(sql);
      } catch (e) {
        await conn.query('UPDATE `_prisma_migrations` SET logs = ? WHERE id = ?', [String((e as Error).message).slice(0, 60000), id]);
        throw new Error(`Migration ${name} failed: ${(e as Error).message}`);
      }
      await conn.query('UPDATE `_prisma_migrations` SET finished_at = NOW(3), applied_steps_count = 1 WHERE id = ?', [id]);
      log(`[migrate] applied ${name}`);
      applied++;
    }
    await conn.query("SELECT RELEASE_LOCK('arka_migrate')");
    return applied;
  } finally {
    await conn.end();
  }
}
