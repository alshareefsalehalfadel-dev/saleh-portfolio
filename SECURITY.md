# Security Policy

## Scope

This repository powers the static personal portfolio website of **Al-Sharif Saleh Al-Fadel** (`saleh-portfolio`).

- Pure static typographic build (`output: 'static'` in Astro) — zero WebGL/3D runtimes, zero backend APIs, no databases, no authentication sessions, and no server-side PII storage.
- Zero third-party font CDNs (`JetBrains Mono`, `Syne`, and `Inter` are self-hosted via `@fontsource`).
- Strict Content Security Policy (`default-src 'none'`, `script-src 'self'`, `style-src 'self'`, `font-src 'self'`, `img-src 'self' data:`, `connect-src 'self'`, `frame-ancestors 'none'`) configured identically across `public/_headers`, `vercel.json`, `astro.config.mjs`, and `src/layouts/Layout.astro` (excluding `frame-ancestors`, which is enforced via HTTP response headers).
- All outbound `target="_blank"` links enforce `rel="noopener noreferrer"`.
- Zero dangerous HTML injection sinks (`innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`) or dynamic code execution (`eval`, `new Function`).

## Reporting a Vulnerability

If you discover a security issue, please report it responsibly:

- **Contact:** `alshareefsalehalfadel@gmail.com`
- **Subject:** `[SECURITY] saleh-portfolio — <short summary>`
- **Acknowledgement SLA:** Within **48 hours**

Please include reproduction steps, affected URL or file path, and proof-of-concept details where applicable. Do not publicly disclose vulnerabilities before remediation is coordinated.

## Automated Gates

Every push and pull request runs `.github/workflows/security-gate.yml`:

1. `npm audit --omit=dev --audit-level=moderate`
2. `npx tsc --noEmit`
3. `npm run build` plus automated assertions against `dist/index.html` (zero external font CDNs, zero inline `<script>` / `<style>` tags)
4. `semgrep scan` using `.semgrep/portfolio-security.yml` and curated TypeScript/security/secrets rulesets
