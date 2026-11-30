import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['apps/web-xiaoman/src/**/*.test.ts'], environment: 'node' },
});
