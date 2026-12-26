# Blue Team Production Defense & Legal-Compliance Audit

**Repository:** `alshareefsalehalfadel-dev/saleh-portfolio`  
**Branch:** `main`  
**Audit Date:** December 26, 2026  
**Target Architecture:** Astro 7.5.3 static site (`output: 'static'`) + Basement Foundry Hybrid UI + scoped Three.js WebGL2 stages (`saleh-hero.glb`, `velvex-hoodie.glb`) + Lenis

---

## 1. Attack Surface & Threat Model

- **Server-side surface:** None (zero API routes, zero SSR, zero databases, zero auth sessions, zero secrets).
- **Client-side PII surface:** Zero cookies, zero `localStorage`, zero analytics/telemetry scripts. The `[07]` contact form prepares a local `mailto:` draft only.
- **External origin dependencies at runtime:** **Zero.** All webfonts (`JetBrains Mono`, `Syne`, `Inter`) are self-hosted locally via `@fontsource/jetbrains-mono`, `@fontsource/syne`, and `@fontsource/inter`.
- **Outbound navigation:** All external `<a>` tags with `target="_blank"` enforce `rel="noopener noreferrer"`.

---

## 2. Supply-Chain & `npm audit` Remediation

- `astro@7.5.3` + `overrides` (`"css-what": "8.1.0"`, `"domutils": "4.1.2"`) + `@fontsource/jetbrains-mono@6.0.0`, `@fontsource/syne@6.0.0`, `@fontsource/inter@6.0.0` (removed unused `@fontsource/doto` and `gsap`).
- Result: **`found 0 vulnerabilities`** (`npm audit` exit `0`).

---

## 3. Tightened CSP & HTTP Security Headers

Configured identically across `public/_headers`, `vercel.json`, `astro.config.mjs`, and `src/layouts/Layout.astro` (excluding `frame-ancestors`, enforced via HTTP headers):

- `Content-Security-Policy`: `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self' blob:; manifest-src 'self'; media-src 'none'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' mailto:; upgrade-insecure-requests;`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()`
- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Resource-Policy: same-origin`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`

---

## 4. Verification Evidence

| Gate | Result |
| --- | --- |
| `npm audit` | **`found 0 vulnerabilities` (exit `0`)** |
| `npx tsc --noEmit` | **PASS (exit `0`)** |
| `npm run build` | **PASS (`624ms`, exit `0`)** |
| `dist/index.html` static check | `googleFonts: False`, `inlineStyleTag: False`, `inlineStyleAttr: False`, `inlineScriptTag: False` |
| `uvx semgrep scan` | **PASS — 133 rules, 7 targets, 0 findings (exit `0`)** |
| Playwright vs `dist/` serving `public/_headers` (`1280×937`, `1440×900`, `390×844`) | Both `.glb` files HTTP `200`, `externalRequests: []`, `cspViolations: []`, `consoleErrors: []`, `pageErrors: []`, `bodyBg: "rgb(18, 18, 18)"`, `nowrapLines: 1`, `heroTextClip: false`, `emberFilledButtons: 0`, `dropShadows: 0`, `sidebarOverlap: false`, `overflowX: false`, `loadedFonts: ["JetBrains Mono", "Syne", "Inter"]`, `heroModelLoaded: true`, `velvexModelLoaded: true`, `?static=1` hard-edged fallback verified |
