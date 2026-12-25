import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: 'https://saleh-portfolio.pages.dev',
  compressHTML: true,
  build: {
    inlineStylesheets: 'auto',
  },
  server: {
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    },
  },
  vite: {
    build: {
      chunkSizeWarningLimit: 700,
    },
  },
});
