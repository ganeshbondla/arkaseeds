import path from 'node:path';
import { z } from 'zod';

const isProd = process.env.NODE_ENV === 'production';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(isProd ? 32 : 8, 'JWT_SECRET must be at least 32 characters'),
  ENCRYPTION_KEY: z.string().min(isProd ? 32 : 8, 'ENCRYPTION_KEY must be at least 32 characters'),
  PUBLIC_URL: z.string().default('http://localhost:5173'),
  UPLOADS_DIR: z.string().default('./uploads'),
  CLIENT_DIST: z.string().optional(),
  CRON_TOKEN: z.string().optional().default(''),
  TRUST_PROXY: z.string().optional().default('1'),
  // "Designed & developed by XYZ" credit shown on the website, admin and emails. Leave CREDIT_NAME empty to hide it.
  CREDIT_NAME: z.string().optional().default(''),
  CREDIT_URL: z.string().optional().default(''),
  CREDIT_TEXT: z.string().optional().default(''),
  CREDIT_TEXT_TE: z.string().optional().default(''),
  CREDIT_TEXT_HI: z.string().optional().default(''),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const msg = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  // eslint-disable-next-line no-console
  console.error(`\n[config] Invalid environment variables:\n${msg}\n`);
  throw new Error('Invalid environment configuration');
}

const env = parsed.data;

export const config = {
  ...env,
  isProd: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  publicUrl: env.PUBLIC_URL.replace(/\/+$/, ''),
  uploadsDir: path.resolve(env.UPLOADS_DIR),
};
