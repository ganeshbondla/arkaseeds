import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from './generated/prisma/client';
import { config } from './config';

function adapterFromUrl(url: string) {
  const u = new URL(url);
  return new PrismaMariaDb({
    host: u.hostname,
    port: u.port ? Number(u.port) : 3306,
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.replace(/^\//, ''),
    // shared hosting limits concurrent connections; keep the pool small
    connectionLimit: Number(u.searchParams.get('connection_limit') || 5),
    allowPublicKeyRetrieval: true,
  });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? new PrismaClient({ adapter: adapterFromUrl(config.DATABASE_URL) });

if (!config.isProd) globalForPrisma.prisma = prisma;

export * from './generated/prisma/client';
