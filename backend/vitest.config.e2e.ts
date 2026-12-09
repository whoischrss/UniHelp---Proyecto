import { defineConfig } from 'vitest/config';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const TEST_DB =
  process.env.TEST_DATABASE_URL ??
  'postgresql://unihelp_user:unihelp_password@localhost:5433/unihelp_test?schema=public';

// Variables para el proceso de pruebas y para el globalSetup (migraciones).
Object.assign(process.env, {
  DATABASE_URL: TEST_DB,
  JWT_SECRET: 'e2e-secret',
  AUTH_RATE_LIMIT: '10000',
  UPLOADS_DIR: join(tmpdir(), 'unihelp-e2e-uploads'),
});

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    globalSetup: ['./test/global-setup.ts'],
    fileParallelism: false,
    env: {
      DATABASE_URL: TEST_DB,
      JWT_SECRET: 'e2e-secret',
      AUTH_RATE_LIMIT: '10000',
      UPLOADS_DIR: join(tmpdir(), 'unihelp-e2e-uploads'),
    },
  },
});
