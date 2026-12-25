# Blue Team Production Defense Gate (Repo Rule Scaffold)

> **Installation:** Copy this file into your repository at `.agent/rules/blue-team-gate.md` or `.agents/rules/blue-team-gate.md` so every AI agent, contributor, and PR automatically enforces the Blue Team launch gate.

---

## Mandatory Security, Production Defense & Legal-Compliance Gate

Before opening a PR, merging, deploying, or claiming any website, app, API, worker, or build task is "complete", "ready", or "safe to launch":

1. **Invoke `/blue-team-production-defense`** (or follow `C:\Users\ASUS\.gemini\config\skills\blue-team-production-defense\SKILL.md`) using the stack-aware router for this repository (`Static Site`, `Serverless / Cloudflare Workers + D1`, `Node / Next.js Full-Stack`, or `Docker / Kubernetes`).
2. **Ban Vague Answers:** Never accept or write `"we'll sort that out later"`, `"TBD"`, `"coming soon"`, `"probably fine"`, or `"browser validation handles it"`. Every control must be **built, tested, and backed by fresh evidence**.
3. **Layer 1 Foundations Required (Before Launch / First Real Client):**
   - `01-security-rules.md` — server-side validation on every field, sanitization/encoding, secrets vault proof, exact wrong-password brute-force lockout threshold, encryption status, and named patching owner + cadence.
   - `02-login-rules.md` — individual accounts (zero shared logins), server-enforced session expiration, least-privilege RBAC + cross-tenant IDOR protection, and permission change audit log.
   - `03-data-rules.md` — data minimization inventory, PCI/payment isolation (zero card numbers in DB), E2E encryption + exact DB region, tested client deletion SLA + named owner, and privacy-law matrix (GDPR, UK GDPR, LGPD, PIPEDA, Alberta PIPA, BC PIPA, Québec Law 25).
   - `04-threat-map.md` — risk-rated attack surface (Login, Contact forms, File uploads, Admin panel, API) + pen test schedule strictly enforcing: `Threat Map -> Pen Test -> Launch -> First Clients`.
   - `05-launch-checklist.md` — binary 100% PASS gate before any real client signs in.
4. **Layer 2 Production Defense (`modules/001`–`101`):** Implement and verify every applicable module for this repo's stack (marking skipped modules `N/A (justified)`). Never skip SSRF, SQLi, XSS, CSRF, CORS, Secrets Management, IAM, Rate Limiting, Timeouts, Idempotency, Backups, or Logging on internet-facing apps.
5. **Layer 3 Legal Compliance (`legal-compliance/01`–`06`):** If this PR touches signup/OAuth, web fonts, analytics/session replay, outbound email, subscription checkout, or user file uploads:
   - Work on a `compliance-fixes` branch (one issue per commit, user-approved diffs only).
   - Never invent legal copy, postal addresses, or agent details — use explicit `TODO` placeholders.
   - Flag all legal copy/policies/compliance flows for qualified lawyer review before live traffic.
6. **Mandatory Automated Scans (Fresh Output Required):**
   - If `/semgrep` or `semgrep/skills` is installed, invoke it; otherwise run **`uvx semgrep scan --config p/security-audit --config p/secrets --error .`**.
   - Run Trail of Bits attack-surface mapping and `/code-security` automatically **when installed**; otherwise complete `04-threat-map.md` + Layers 1–3 manually alongside CI scanning.
   - Ensure `.github/workflows/ci-blue-team-scan.yml` passes on the PR commit with **0 secrets**, **0 blocking Semgrep findings**, and **0 unaddressed Critical/High dependency vulnerabilities**.
7. **Hard Block:** Do NOT mark a task complete, approve a release PR, or deploy if any applicable check above fails or lacks fresh verification evidence.

---

## PR Checklist (Copy Into Pull Request Description)

- [ ] Server-side validation & parameterization verified for all new/modified inputs and DB queries
- [ ] Authn/authz & tenant scoping verified (zero IDOR, zero shared credentials, no secrets in code/client bundle)
- [ ] Exact brute-force / rate-limit / timeout / error-handling controls verified for new endpoints
- [ ] Semgrep (`uvx semgrep` or `/semgrep`), secrets scan, and dependency audit passed (`0` blocking issues)
- [ ] Applicable Layer 2 modules verified (non-applicable marked `N/A (justified)`)
- [ ] Applicable Layer 3 legal playbooks checked (`COPPA`, `GDPR Fonts`, `CIPA Replay`, `CAN-SPAM`, `CA ARL`, `DMCA`) with `TODO` placeholders and lawyer-review flag
- [ ] Launch-impacting PRs only: `templates/05-launch-checklist.md` is 100% PASS (Threat Map → Pen Test → 0 open issues)
