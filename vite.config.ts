/// <reference types="vitest" />
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  build: {
    rollupOptions: {
      // Two entry pages, one codebase: / in English and /zh/ in Chinese. Each
      // HTML file sets <html lang>, which is all the app reads to pick a locale.
      input: {
        main: `${here}index.html`,
        zh: `${here}zh/index.html`,
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'https://oeis.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  test: {
    environment: 'node',
  },
});
