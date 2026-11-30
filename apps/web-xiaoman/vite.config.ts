import { defineConfig } from '@vben/vite-config';

export default defineConfig(async () => ({
  application: {
    archiver: false,
    devtools: false,
    nitroMock: false,
    pwa: false,
  },
  vite: {
    build: { target: 'es2022' },
    server: { host: '127.0.0.1', port: 5196, strictPort: true },
  },
}));
