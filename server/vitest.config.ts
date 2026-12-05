import os from 'node:os';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Integration tests need a MariaDB/MySQL database that can be wiped: TEST_DATABASE_URL.
const db = process.env.TEST_DATABASE_URL || 'mysql://arka:arka_dev_pw@localhost:3306/arka_test';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/global-setup.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: db,
      JWT_SECRET: 'test-secret-test-secret-test-secret-123',
      ENCRYPTION_KEY: 'test-key-test-key-test-key-test-key-123',
      PUBLIC_URL: 'https://www.arkaseeds.test',
      UPLOADS_DIR: path.join(os.tmpdir(), 'arka-test-uploads'),
      CRON_TOKEN: 'cron-test',
      SEED_ADMIN_EMAIL: 'admin@test.local',
      SEED_ADMIN_PASSWORD: 'TestPassword123',
    },
  },
});
