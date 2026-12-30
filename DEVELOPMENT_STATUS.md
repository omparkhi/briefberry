# Briefberry — Development Status & Checkpoint

**Last Updated:** 2026-12-29 (Phase 03D stabilization)  
**Branch:** `main` · **Recovery checkpoint commit:** `d1f999a` (plus Phase 03D edits; not pushed)  
**Source of Truth:** `docs/AI_Sales_Marketing_Master_Development_Tracker.xlsx`

> **Sequencing Clarification (Implementation Phases vs Roadmap Milestones):**  
> *Phase 03C* (Intelligent OCR Fallback), *Phase 03D* (Project Stabilization & Handover), and *Phase 04* (**Live AI Business Research Experience**) are **onboarding implementation subphases within M02**. They are **NOT** the `M04` roadmap milestone (**Lead Discovery**). Neither **Phase 04** nor **M04** has started.

## Next Approved Phase
- **Pending user approval:** **Phase 04 — Live AI Business Research Experience** (M02 onboarding subphase).  
- **Do not start** `M04-T001` (Lead Discovery) or any new roadmap milestone until explicitly approved.

## Phase 03D Stabilization Summary (2026-12-29)
1. **Git Recovery Checkpoint:** Created local commit `d1f999a` on `main` (no remote push). Added `/client.zip` (65.5 MB accidental archive) and `client/e2e/.last-run-ids.json` to `.gitignore`; confirmed `server/.env` remains ignored.
2. **`M02-T004` Claim Attribution Integrity Hardened:**
   - Removed `confirmedAt`, `confirmedByUserId`, `originalAiValue`, and `originalAiSourceType` from `claimUpdateSchema` in `server/src/modules/business-profile/businessProfile.routes.js`.
   - Updated `normalizeClaimForSave()` in `server/src/modules/business-profile/businessProfile.repository.js` to require explicit `userConfirmed === true` against a matching stored DB claim, derive confirmation actor & timestamp strictly server-side, preserve trusted DB `evidence`/`sourceUrl`/`confidence`/`originalAiValue`/`originalAiSourceType`, and downgrade unseen or missing-intent `USER_CONFIRMED` claims to `INFERRED`.
   - Added focused regression tests in `server/tests/businessProfileIntegrity.test.js` (spoofed metadata, missing intent, fabricated unseen claim, subsequent edit re-stamping, unauthorized `MEMBER` 403).
3. **Playwright Workspace Dropdown Repair:** Added shared dropdown helpers (`openWorkspaceSwitcher`, `selectWorkspaceByName`, `openNewWorkspaceForm`, `getWorkspaceSwitcherText`) in `client/e2e/workspace.js` and updated `client/e2e/m01-t006.spec.js` away from legacy `select.org-select` / `.badge` selectors without modifying production UI. (`m02-v2-business-profile.spec.js` and `m03-t004-icps.spec.js` already used `selectedWorkspaceId`.)
4. **Docs Reconciled:** Updated `AGENTS.md` (tool-agnostic + OCR + Phase vs Milestone rules), `BRIEFBERRY_HANDOVER.md` (reference only, no duplicate status tables), and this file.
5. **Tracker Inspected (no edits made):** `Engineering Tasks` `Q16–Q18` hold Phase 03C notes; `M02` and `M03` task statuses remain `Not Started` pending full exit evidence. **Suspected `Dashboard!A8` formula bug reported:** `=IFERROR(B5/B4,0)` references empty cells instead of `=IFERROR(C5/A5,0)` (`13/64 = 20.31%`).

## Phase 03C — Offline OCR Fallback (Implemented, M02 Onboarding Subphase)
- **M02-T002:** Authenticated edit permission, per-user rate-limited upload (`15/min`), Redis-scoped staging (`onboarding:document:{org}:{user}:{id}`, `86400s` TTL), and Redis OCR slot lease (`briefberry:ocr:slot:*`, default concurrency `1`, Lua atomic release, `429 OCR_BUSY`).
- **M02-T003:** Native PDF.js text plus selective **offline English printed-text OCR** (`@tesseract.js-data/eng`, `cacheMethod: "none"`, no CDN). Limits: 5 × 5 MiB files, 100 pages/PDF, combined OCR default 20 pages / 180s, 30,000 chars/doc. DOCX (`yauzl` + `saxes`) and UTF-8 TXT remain text-only. Isolated child parser (`env: {}`, `192 MB` heap limit) with external watchdog. Original bytes are discarded after parsing.
- **M02-T004:** Streaming NDJSON OCR progress in `OnboardingConversation.jsx`; partial results require explicit consent checked server-side.
- **OCR Limitations:** English printed PDFs only; handwritten/poor/non-English scans unsupported; no production Linux load test yet; live queue-to-Sarvam path with OCR attachments remains unverified.

### Phase 03C Development Benchmark (Previously Reported)
Windows x64, Node 24.20.0, i3-1215U, 7.69 GiB RAM (`node scripts/benchmarkOcr.js`, synthetic grayscale English pages, network blocked, no Redis/AI latency):

|Pages|OCR attempts|Init ms|Total s|s per input page|Peak parser MiB|CPU, one core = 100%|Local health p95 / max ms|Word accuracy|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|1 scan|1|846|4.25|4.25|193.1|112.6%|61.4 / 126.8|100%|
|5 scans|5|577|10.67|2.13|217.0|105.2%|26.1 / 45.2|100%|
|10 scans|10|961|20.20|2.02|219.2|103.2%|29.3 / 57.1|100%|
|2 native + 2 scans|2|522|4.83|1.21|214.3|121.4%|20.4 / 20.7|100%|

## Module Status Matrix (Reconciled)

| Module | Scope | Codebase Status | Notes |
| --- | --- | --- | --- |
| **M00** | Repo, Vite, Express, PG/Prisma, Redis/BullMQ, Zod env, Pino logs, CI | Implemented (Tracker: Completed) | `env`, `health`, `middleware` pass; clean-checkout replay/Compose & live Redis probe remain open per audit |
| **M01** | Auth, HTTP-only cookies, orgs, memberships, invites, RBAC, tenant isolation, audit logs | Implemented (Tracker: Completed) | `permissions` pass; `m01-t006.spec.js` selectors updated (needs live API to re-run); email reset delivery pending |
| **M02** | Multi-page crawl + Playwright SPA fallback, Sarvam `sarvam-105b` v2, 14 fields, `USER_CONFIRMED`, full `approvedSnapshot` + **Phase 03C** offline OCR + **Phase 03D** attribution fix | Implemented / Partial (Tracker: Not Started, `Q16–Q18` notes) | Backend integrity & OCR suites pass; live Sarvam + OCR run & Attendify SPA timeout investigation remain open |
| **M03** | `IcpProfile`/`IcpVersion` immutable trigger + composite FKs, `/api/v1/icps`, Sarvam `/suggest` sanitizer, ICP UI & filter preview | Implemented / Partial (Tracker: Not Started) | Backend schema/API/AI suites pass; `m03-t004-icps.spec.js` needs live API to re-run |
| **Phase 04 (M02)** | Live AI Business Research Experience | **Not Started** | Next approved onboarding phase (awaiting approval) |
| **M04–M14** | Lead discovery, signals, enrichment, scoring, agents, copywriting, outreach, inbox, CRM, analytics, billing | **Not Started** | Do not start until approved |

## Verification Results

### Newly Verified in Phase 03D (2026-12-29, Sarvam mocked — zero paid API calls)
- `server`: `npm run check` **passed** · `npx prisma validate` **passed** · `npm test -- --pool=threads --maxWorkers=1` **passed — 13/13 files, 85/85 tests** (`116.43s`)
- `client`: `npm run lint` **passed (0 errors)** · `npm run build` **passed (2,731 modules, `28.75s`; chunk warning: `index-DGND2F3I.js` 512.20 kB)**
- `client` Playwright (`m02-onboarding.spec.js --trace off --timeout=90000`): **9/9 passed (`34.0s`, intercepted APIs)**
- `client` Playwright (`npx playwright test --list`): **26 tests discovered across 4 files**

### Not Executed in Phase 03D / Previously Reported Only
- Live-backend Playwright specs (`m01-t006.spec.js` [8], `m02-v2-business-profile.spec.js` [5], `m03-t004-icps.spec.js` [4]): **NOT executed in Phase 03D** because local API (`localhost:5000`) was offline. (Previously reported passing prior to the custom workspace dropdown refactor.)
- Live Sarvam queue-to-extraction path with OCR document attachments: **unverified** (no paid API calls executed).
- Phase 03C benchmark table above: **previously reported** (not re-run in Phase 03D).

## Remaining Blockers & Open Debt
1. **[Live E2E Verification]** Start local PostgreSQL, Redis, API (`:5000`), and worker to run `m01-t006.spec.js`, `m02-v2-business-profile.spec.js`, and `m03-t004-icps.spec.js` against the updated dropdown helpers.
2. **[M02-T003]** Investigate Attendify SPA crawl timeouts (`1 fetched / 6 failed` at `15,000 ms` `page.goto`).
3. **[OCR / Prod]** Live Sarvam + OCR integration verification; production Linux load test; English printed text only.
4. **[Security / Prod]** OS/VPC egress firewall for Chromium DNS rebinding; restrict `/api/v1/jobs/test` and write-capable `GET /api/v1/db-health` outside development; real email delivery for password resets/invites; DB backup/restore drill (`QA-020`).
5. **[Tracker]** Fix `Dashboard!A8` formula (`=IFERROR(B5/B4,0)` → `=IFERROR(C5/A5,0)`) once approved; reconcile `M02`/`M03` tracker rows when exit evidence is complete.
6. **[Minor UI / Cleanup]** Vite `512.20 kB` chunk warning; wire topbar search/bell and homepage hero URL handoff; review unreferenced `client/src/assets/briefberry.png`.

## Working Modules — Do Not Unnecessarily Rewrite
- `server/src/modules/auth/*`, `organizations/*`, `memberships/*`, `invitations/*`, `permissions/*`, `audit/*`
- `server/src/modules/business-profile/*` & `server/src/modules/ai/*`
- `server/src/modules/icps/*` & existing 6 Prisma migrations
- `client/src/styles/tokens.css`, `HomePage.jsx`, `AuthViews.jsx`, `WorkspaceSidebar.jsx`, `WorkspaceTopbar.jsx`
