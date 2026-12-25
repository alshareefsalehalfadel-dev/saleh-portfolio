import { defineConfig } from 'astro/config';

const CSP_HEADER =
  "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self' blob:; manifest-src 'self'; media-src 'none'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' mailto:; upgrade-insecure-requests;";

export default defineConfig({
  output: 'static',
  site: 'https://saleh-portfolio.pages.dev',
  compressHTML: true,
  build: {
    inlineStylesheets: 'never',
  },
  server: {
    headers: {
      'Content-Security-Policy': CSP_HEADER,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy':
        'camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()',
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Resource-Policy': 'same-origin',
    },
  },
  vite: {
    build: {
      chunkSizeWarningLimit: 700,
      assetsInlineLimit: 0,
    },
  },
});
