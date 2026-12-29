# Briefberry — Development Status & Checkpoint

**Last Updated:** 2026-12-28  
**Branch:** `main` @ `0dae870` (with uncommitted M02, M03, and UI modularization work)  
**Source of Truth:** `docs/AI_Sales_Marketing_Master_Development_Tracker.xlsx`

## Onboarding redesign checkpoint — 2026-12-28

**Phase 03C implemented for review.** This is an M02 onboarding subphase. Phase 04 has not started. The older module matrix below predates these changes.

- **M02-T002** — Authenticated edit permission, scoped uploads and the decision before analysis remain in place. The API leases one shared Redis OCR slot by default. A loopback Redis test with simultaneous mixed uploads returned one success and one OCR_BUSY, released the slot, verified the 86,400-second TTL, denied a second workspace and uploader, and preserved native and scanned page order.
- **M02-T003** — Native PDF.js text plus selective offline Tesseract OCR for English printed pages. Five 5 MiB files, 100 pages per PDF. DOCX body and UTF-8 TXT remain text-only. Combined OCR defaults to 20 pages and 180 seconds. Staged evidence retains page offsets and extraction issues. Up to 30,000 characters per document enter the existing bounded untrusted Sarvam context. Original bytes are discarded. Workspace source excerpts and evidence can survive the temporary Redis key. See [architecture and deployment](docs/02_SYSTEM_ARCHITECTURE.md).
- **M02-T004** — Upload bytes and actual page events drive status in the existing dialog. Incomplete results require explicit consent, also checked server-side. Retry, removal, skip, manual onboarding and refresh recovery remain available. Reselect files after reload.
- **Verification** — Server npm run check and npm test -- --pool=threads --maxWorkers=1 passed 84 tests across 13 files. Client npm run lint and npm run build passed (512.20 kB chunk warning). Chromium playwright test m02-onboarding.spec.js --trace off --timeout=90000 passed 9 cases with intercepted APIs. No paid AI request. The live queue-to-Sarvam path and production load remain unverified.

### Phase 03C development benchmark

Windows x64, Node 24.20.0, i3-1215U, 7.69 GiB RAM. Run node scripts/benchmarkOcr.js from server with LOG_LEVEL=silent. One measured run per case after the final confidence filter. Synthetic 1200 × 1600 grayscale English pages with six clean lines. Fixture generation excluded. Parser network access blocked using tests/fixtures/offline.cjs. No Redis lease or AI latency is included.

|Pages|OCR attempts|Init ms|Total s|s per input page|Peak parser MiB|CPU, one core = 100%|Local health p95 / max ms|Word accuracy|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|1 scan|1|846|4.25|4.25|193.1|112.6%|61.4 / 126.8|100%|
|5 scans|5|577|10.67|2.13|217.0|105.2%|26.1 / 45.2|100%|
|10 scans|10|961|20.20|2.02|219.2|103.2%|29.3 / 57.1|100%|
|2 native + 2 scans|2|522|4.83|1.21|214.3|121.4%|20.4 / 20.7|100%|

Peak RSS and CPU use process.resourceUsage for the parser including OCR, sampled before exit. CPU divides user plus system time by full wall time. The API served 315 loopback health probes. Accuracy is one minus normalized word edit distance ignoring case and punctuation. These controlled results cannot predict real-world performance on noisy, rotated or complex pages.

Installed English model 2,952,873 bytes compressed. Full local server dependencies increased from 494,778,362 to 560,525,648 bytes immediately after installation (+62.7 MiB). Local non-dev dependency estimate 509,204,902 bytes plus 252,188 bytes server source, 32,480 bytes Prisma and 2,340,643 bytes client dist, approximately 488.1 MiB. This is a lockfile-classified local file estimate, excluding Node, OS, browser binaries, data services and runtime overhead. Measure the target production artifact separately.

- **Tracker** — Engineering Tasks Q16–Q18 contain notes only. Task IDs, milestones, status, percentages, styles and formulas remain unchanged.

## Module Status Matrix

| Module | Feature | Status | Key Verification |
| --- | --- | --- | --- |
| **M00** | Repo, Vite, Express, PG/Prisma, Redis/BullMQ, Zod env, Pino logs, CI | **Verified Complete** | `env.test.js`, `health.test.js`, `middleware.test.js`, `ci.yml` |
| **M01** | Auth, HTTP-only cookies, orgs, memberships, invites, RBAC, tenant isolation, audit logs | **Verified Complete** | `permissions.test.js`, `m01-t006.spec.js` (8/8 prior run) |
| **M02** | Multi-page crawl + Playwright SPA fallback + `robots.txt` + `sitemap.xml` + `apex ↔ www` | **Verified Complete** | `urlSafety.test.js` (7/7), `crawler.test.js` (7/7), live Attendify & Cal.com runs |
| **M02** | Sarvam `sarvam-105b` v2 extraction, editable 14 fields, `USER_CONFIRMED`, non-destructive sources, full `approvedSnapshot` | **Verified Complete** | `businessProfileAi.test.js` (8/8), `businessProfileIntegrity.test.js` (5/5), `m02-v2-business-profile.spec.js` (5/5) |
| **M03-T001** | `IcpProfile` & `IcpVersion` schema, composite FKs, immutability trigger | **Verified Complete** | `icpSchema.test.js` (5/5), live PG negative FK & trigger tests |
| **M03-T002** | `/api/v1/icps` CRUD, row-locked versioning, activate, archive, versions, RBAC | **Verified Complete** | `icps.test.js` (4/4), live PG 5-way concurrency test (`[1..6]`) |
| **M03-T003** | `POST /api/v1/icps/suggest` (Sarvam `sarvam-105b`) + strict evidence sanitization | **Verified Complete** | `icpSuggestion.test.js` (6/6), live Sarvam smoke test (`anyUserConfirmed: false`) |
| **M03-T004** | ICP management UI, editor, evidence, history, activation confirm, provider filter mapping | **Verified Complete** | `m03-t004-icps.spec.js` (4/4), `eslint`, `vite build` |
| **UI Polish** | Modular workspace routes (`/business-profile`, `/icps`, `/settings`, `/members`, `/invitations`, `/audit`), collapsible sidebar w/ compact `"b"` icon, white workspace dropdown w/ `+ New workspace`, sticky topbar, pure white bg | **Implemented & Build Verified** | `eslint` (0 errors), `vite build` (2,730 modules) |
| **M04–M14** | Lead discovery, signals, enrichment, scoring, agents, copywriting, outreach, inbox, CRM, analytics, billing | **Planned — Not Started** | — |

## Latest Test Results
- `server`: `npm run check` passed · `npx prisma validate` passed · **11/11 Vitest suites (68/68 tests) passed**
- `client`: `npm run lint` passed (0 errors) · `npm run build` passed (2,730 modules)
- Playwright E2E: passed prior to the latest custom-dropdown sidebar refactor (needs selector update — see P0 below).

## Known Issues & Tech Debt
1. **[P0 / Medium]** Update Playwright E2E specs (`m01-t006`, `m02-v2-business-profile`, `m03-t004-icps`) from old native `select.org-select` to the new custom workspace dropdown in `WorkspaceSidebar.jsx`.
2. **[P0 / Medium]** Investigate why the latest local Attendify crawl reported `1 fetched / 6 failed`.
3. **[P0 / Low]** Commit the verified M02 + M03 + UI modularization changes on `main` (pending user approval).
4. **[P1]** Begin **M04 (AI Lead Discovery)**: `M04-T001` → `M04-T002` → `M04-T003` → `M04-T004` (evaluate Apollo/PDL) → `M04-T005` → `M04-T006`.
5. **[P2]** Production OS/VPC egress firewall for Chromium DNS rebinding; real email delivery for invites/password resets; DB backup/restore drill (`QA-020`); Sentry monitoring; update Excel tracker (`docs/AI_Sales_Marketing_Master_Development_Tracker.xlsx`).
6. **[P3]** Wire topbar `Search workspace (⌘K)` and notification bell; homepage hero URL → onboarding handoff; ICP snapshot visual diff viewer; tag/chip inputs in ICP editor; remove unreferenced `client.zip` and `client/src/assets/briefberry.png`.

## Working Modules — Do Not Unnecessarily Rewrite
- `server/src/modules/auth/*`, `organizations/*`, `memberships/*`, `invitations/*`, `permissions/*`, `audit/*`
- `server/src/modules/business-profile/*` & `server/src/modules/ai/*`
- `server/src/modules/icps/*` & existing 6 Prisma migrations
- `client/src/styles/tokens.css`, `HomePage.jsx`, `AuthViews.jsx`, `WorkspaceSidebar.jsx`, `WorkspaceTopbar.jsx`
