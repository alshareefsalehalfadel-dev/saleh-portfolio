# Blue Team Production Defense & Legal-Compliance Audit

**Repository:** `alshareefsalehalfadel-dev/saleh-portfolio`  
**Branch:** `security/blue-team-gate`  
**Audit Date:** December 25, 2026  
**Target Architecture:** Astro 7.5.3 static site (`output: 'static'`) + Three.js + GSAP + Lenis

---

## 1. Attack Surface & Threat Model

- **Server-side surface:** None (zero API routes, zero SSR, zero databases, zero auth sessions, zero secrets).
- **Client-side PII surface:** Zero cookies, zero `localStorage`, zero analytics/telemetry scripts. The Station 07 contact form prepares a local `mailto:` draft only.
- **External origin dependencies at runtime:** **Zero.** Fonts (`Doto` and `Inter`) are bundled locally via `@fontsource/doto` and `@fontsource/inter`.
- **Outbound navigation:** All 7 external `<a>` tags with `target="_blank"` enforce `rel="noopener noreferrer"`.

---

## 2. Supply-Chain & `npm audit` Remediation

| Phase | Action | Result |
| --- | --- | --- |
| Baseline (`astro@^5.7.0`) | `npm audit --omit=dev` | **9 vulnerabilities** (1 low, 2 moderate, 5 high, 1 critical) |
| Upgrade | Upgraded `astro` `5.7.0 → 7.5.3` + added `@fontsource/doto@6.0.0`, `@fontsource/inter@6.0.0` | **5 transitive vulnerabilities** remaining in `svgo → css-select → css-what / domutils` (critical & direct Astro/esbuild/sharp/zod advisories eliminated) |
| Transitive Pinning | Added `overrides` in `package.json`: `"css-what": "8.1.0"`, `"domutils": "4.1.2"` | **`found 0 vulnerabilities`** (`npm audit` exit `0`) |

---

## 3. Tightened CSP & HTTP Security Headers

Configured across `public/_headers`, `vercel.json`, `astro.config.mjs`, and `src/layouts/Layout.astro` (excluding `frame-ancestors`, which is enforced via HTTP response headers).

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; media-src 'none'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' mailto:; upgrade-insecure-requests;` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Resource-Policy` | `same-origin` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains; preload` |

### Key Hardening Fixes Found During Verification
1. **Removed all inline styles & inline scripts:** Set `build.inlineStylesheets: 'never'` in `astro.config.mjs`, removed `style=""` from `<body>` and Station 06 `<h2>` tags (`dist/index.html` confirmed zero `<style>`, zero `style="`, zero inline `<script>`).
2. **Prevented Vite `data:` font inlining:** Vite's default `assetsInlineLimit` (`4096` bytes) inlined small `@fontsource/doto` `.woff2` files as `data:` URIs, triggering `font-src 'self'` blocks. Setting `vite.build.assetsInlineLimit: 0` and importing `latin` subsets emitted **8 same-origin `.woff2` files (~85 KB total)** in `dist/_astro/` with **0 CSP violations**.

---

## 4. Static Security Analysis & Verification Evidence

| Gate | Command / Check | Result |
| --- | --- | --- |
| Dependency Audit | `npm audit` | **`found 0 vulnerabilities` (exit `0`)** |
| TypeScript | `npx tsc --noEmit` | **PASS (exit `0`)** |
| Production Build | `npm run build` | **PASS (581ms, exit `0`)** |
| Built HTML Check | `dist/index.html` regex assertions | **PASS** — `googleFontsMatch: false`, `inlineStyleTag: false`, `inlineStyleAttr: false`, `inlineScriptTag: false` |
| Semgrep SAST | `uvx semgrep scan --config .semgrep/portfolio-security.yml --config p/typescript --config p/security-audit --config p/secrets --error --metrics=off src` | **PASS — 133 rules, 9 files, 0 findings (exit `0`)** |
| Playwright (1440×900 & 390×844) | Request, CSP, DOM, WebGL & visual screenshot verification | **PASS** — `externalRequests: []`, `cspViolations: []`, `cspEvents: []`, `consoleErrors: []`, `pageErrors: []`, `loadedFonts: ["Doto", "Inter"]`, `webglActive: true`, `framesRendered: 10`, `imgCount: 1`, `maxRadius: 0`, `overflowX: false`, `cookies: ""`, `localStorageKeys: []` |

---

## 5. Legal & Privacy Compliance Checklist

- [x] **GDPR Self-Hosted Fonts:** Zero calls to `fonts.googleapis.com` / `fonts.gstatic.com` (verified via Playwright network monitor + Semgrep rule `portfolio-no-external-font-cdn`).
- [x] **Zero Cookies / Zero Tracking:** No cookie banner required; confirmed `document.cookie === ""` and `localStorage` empty.
- [x] **In-App Privacy Notice:** `[ PRIVACY ]` button in Station 07 footer opens `#privacy-modal-backdrop` (`role="dialog"`, `aria-modal="true"`, `Escape` close + focus restore).
- [x] **Documentation & CI Gates:** Added `SECURITY.md`, `PRIVACY.md`, `.semgrep/portfolio-security.yml`, `.semgrepignore`, and `.github/workflows/security-gate.yml`.
- [x] **Accessibility & Motion:** `prefers-reduced-motion` honored, semantic landmarks/labels, high-contrast monochrome palette (`#FFFFFF` / `#E5E5E5` on `#000000`).
