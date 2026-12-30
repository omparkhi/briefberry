# Briefberry — Architecture & Engineering Reference

**Maintained for:** Any AI coding assistant or engineer working on Briefberry  
**Initial Audit Date:** 2026-12-28 · **Updated:** 2026-12-29 (Phase 03D stabilization)  
**Repository Root:** `E:\tars\briefberry`  
**Recovery Checkpoint:** `d1f999a` on `main` (see `DEVELOPMENT_STATUS.md` for live checkpoint status)  
**Primary Execution Tracker:** `docs/AI_Sales_Marketing_Master_Development_Tracker.xlsx` (do not duplicate status tables here)

> **Important Sequencing Note:** *Phase 03C* (Intelligent OCR Fallback), *Phase 03D* (Stabilization), and *Phase 04* (Live AI Business Research Experience) are **onboarding subphases within M02** — they are **not** the `M04` roadmap milestone (Lead Discovery). See `DEVELOPMENT_STATUS.md` for current test results, OCR metrics, and the exact next approved phase.

---

## 1. Product Context

- **What Briefberry is:** An AI-powered B2B Sales & Marketing SaaS platform.
- **Core problem solved:** B2B founders and sales teams spend heavy manual effort researching their own positioning, defining Ideal Customer Profiles (ICPs), finding high-intent prospects, enriching contacts, and running personalized outreach.
- **Target customers / users:** B2B founders, startups, agencies, and SMB/mid-market sales & marketing teams (India + global).
- **Vision & objectives (from tracker `docs/AI_Sales_Marketing_Master_Development_Tracker.xlsx`):**
  - **MVP 1A:** Foundation (`M00`) → Auth & Multi-Tenancy (`M01`) → Business Onboarding & Website Intelligence (`M02`) → ICP Builder & Management (`M03`) → Lead Discovery (`M04`) → Buying Signals (`M05`) → Enrichment Waterfall (`M06`) → Deterministic Scoring (`M07`) → Prospecting Agents (`M08`).
  - **MVP 1B:** AI Copywriting (`M09`) → Multichannel Outreach/Sequences (`M10`) → Unified Inbox (`M11`).
  - **MVP 1C:** Contacts/Lists/Lightweight CRM (`M12`) → Analytics (`M13`) → Billing/Usage/Integrations (`M14`).
  - **Post-MVP (Stages 2–9):** WhatsApp automation, AI voice agent, social media marketing, ads, B2C acquisition, human sales workforce, founder WhatsApp assistant, outcome-trained intelligence.
- **Core value proposition:** *"Enter your website. Briefberry learns your business, proposes evidence-backed ICPs, and helps you reach high-intent buyers."*
- **User roles:** `OWNER`, `ADMIN`, `MANAGER`, `MEMBER` (all enforced server-side via RBAC middleware).
- **Current stage:** See `DEVELOPMENT_STATUS.md` for live verification status. `M00`–`M03` and `Phase 03C` (offline OCR fallback) are implemented; `M02-T004` claim attribution integrity was hardened in `Phase 03D`. `Phase 04` (Live AI Business Research Experience — an M02 onboarding subphase) and roadmap milestone `M04` (Lead Discovery) have **not** started.
- **Source of truth:** `docs/AI_Sales_Marketing_Master_Development_Tracker.xlsx` (8 sheets: `Dashboard`, `Product Roadmap`, `Engineering Tasks`, `Integrations`, `DB & API`, `Sprints & Milestones`, `QA & Bugs`, `Decisions & Risks`).

---

## 2. Complete Codebase Audit

### Repository Layout (excluding `node_modules/`, `dist/`, `test-results/`)
```text
briefberry/
├── .github/workflows/ci.yml
├── .env.example
├── README.md
├── docs/
│   └── AI_Sales_Marketing_Master_Development_Tracker.xlsx
├── client/
│   ├── package.json
│   ├── playwright.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vite.config.js
│   ├── eslint.config.js
│   ├── jsconfig.json
│   ├── components.json
│   ├── e2e/
│   │   ├── m01-t006.spec.js
│   │   ├── m02-v2-business-profile.spec.js
│   │   └── m03-t004-icps.spec.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── App.css
│       ├── styles/tokens.css
│       ├── data/cubes.js
│       ├── lib/
│       │   ├── api.js
│       │   ├── icpProviderMapping.js
│       │   └── utils.js
│       ├── context/AuthContext.jsx
│       ├── pages/HomePage.jsx
│       ├── assets/
│       │   ├── briefberry-logo.png      # Full transparent wordmark
│       │   ├── briefberry-icon.png      # Compact "b" icon (collapsed sidebar)
│       │   ├── briefberry.png           # Extra/unreferenced copy
│       │   ├── customer-avatar.jpg
│       │   ├── hero.png / react.svg / vite.svg
│       └── components/
│           ├── AuthViews.jsx
│           ├── WorkspaceApp.jsx
│           ├── auth/AuthLayout.jsx
│           ├── home/
│           │   ├── CubeTexture.jsx
│           │   ├── HeroBackdrop.jsx
│           │   ├── HeroSection.jsx
│           │   ├── SocialProof.jsx
│           │   └── WebsiteInput.jsx
│           ├── layout/
│           │   ├── BriefberryLogo.jsx
│           │   └── Navbar.jsx
│           ├── ui/text-3d-flip.jsx
│           └── workspace/
│               ├── WorkspaceSidebar.jsx
│               ├── WorkspaceTopbar.jsx
│               ├── OnboardingFlow.jsx
│               ├── BusinessProfileView.jsx
│               ├── IcpsView.jsx
│               ├── WorkspaceSettingsView.jsx
│               ├── MembersView.jsx
│               ├── InvitationsView.jsx
│               └── AuditLogView.jsx
└── server/
    ├── package.json
    ├── prisma.config.ts                 # Prisma-generated TS config (keep intact)
    ├── vitest.config.js
    ├── prisma/
    │   ├── schema.prisma
    │   └── migrations/
    │       ├── 20261222121336_init/
    │       ├── 20261223064739_add_user_model/
    │       ├── 20261223065556_add_m01_auth_orgs_tenancy/
    │       ├── 20261224071852_add_m02_business_profile/
    │       ├── 20261226095050_add_m03_icp_schema/
    │       └── 20261226100600_add_m03_icp_composite_fks/
    ├── src/
    │   ├── app.js                       # Express 5 entry point
    │   ├── config/
    │   │   ├── env.js                   # Zod env validation (fail-fast)
    │   │   ├── logger.js                # Pino structured JSON logger + redaction
    │   │   ├── prisma.js                # PrismaClient + @prisma/adapter-pg
    │   │   └── redis.js                 # ioredis managed connections + health check
    │   ├── middleware/
    │   │   ├── requestId.js             # X-Request-ID generation/validation
    │   │   ├── requestLogger.js         # Method, path, status, duration, requestId
    │   │   └── errorHandler.js          # AppError, notFoundHandler, central errorHandler
    │   ├── routes/
    │   │   ├── health.routes.js         # /health, /db-health, /redis-health, /queues/health
    │   │   └── jobs.routes.js           # /jobs/test enqueue & status
    │   ├── queues/
    │   │   ├── index.js
    │   │   ├── test.queue.js
    │   │   └── websiteAnalysis.queue.js
    │   ├── workers/
    │   │   ├── index.js                 # Standalone worker process entry point
    │   │   ├── test.worker.js
    │   │   └── websiteAnalysis.worker.js
    │   └── modules/
    │       ├── ai/
    │       │   ├── ai.gateway.js
    │       │   ├── icpSuggestion.ai.js
    │       │   ├── adapters/sarvam.adapter.js
    │       │   └── prompts/
    │       │       ├── businessProfile.v1.js
    │       │       ├── businessProfile.v2.js
    │       │       └── icpSuggestion.v1.js
    │       ├── audit/ (audit.repository.js, audit.service.js)
    │       ├── auth/ (middleware, routes, controller, service, repository, validation, token.util.js)
    │       ├── business-profile/
    │       │   ├── urlSafety.js
    │       │   ├── htmlExtractor.js
    │       │   ├── browserRenderer.js
    │       │   ├── crawler.js
    │       │   ├── businessProfile.repository.js
    │       │   ├── businessProfile.service.js
    │       │   └── businessProfile.routes.js
    │       ├── icps/ (icp.repository.js, icp.service.js, icp.routes.js)
    │       ├── invitations/ (repository, service, routes)
    │       ├── memberships/ (repository, service)
    │       ├── organizations/ (repository, service, routes)
    │       ├── permissions/ (permissions.js, permission.middleware.js, tenantScope.js)
    │       └── users/ (user.repository.js, password.service.js)
    └── tests/
        ├── env.test.js
        ├── health.test.js
        ├── middleware.test.js
        ├── permissions.test.js
        ├── urlSafety.test.js
        ├── crawler.test.js
        ├── businessProfileAi.test.js
        ├── businessProfileIntegrity.test.js
        ├── icpSchema.test.js
        ├── icps.test.js
        └── icpSuggestion.test.js
```

### Architecture Principles
- **Monorepo (no workspaces tool):** `client/` and `server/` each manage their own `package.json` & `package-lock.json` via `npm`.
- **JavaScript ES modules only** for application code (no TypeScript migration). Only `server/prisma.config.ts` is TypeScript (Prisma-generated; leave intact).
- **Separate API & Worker processes:** `npm run dev` starts Express (`src/app.js`); `npm run worker:dev` starts BullMQ workers (`src/workers/index.js`). They must run independently.
- **Modular backend layers:** `routes` → `service` → `repository` (with Zod validation, centralized `AppError`, and `AuditLog`).
- **Custom History Router on frontend:** `App.jsx` manages `pathname` + `popstate` + `pushState` without `react-router-dom`.

---

## 3. Technology Stack

| Layer | Technology & Version |
| --- | --- |
| Frontend | React `19.3.1`, Vite `8.4.5`, JavaScript (ESM), Tailwind CSS `3.4.19`, PostCSS `8.5.35`, Autoprefixer `10.7.1`, `lucide-react` `1.96.0`, `motion` `15.0.3`, `@base-ui/react` `1.10.0`, `shadcn` `4.24.1` |
| Backend | Node.js (v24.20.0 locally, Node 22 in CI), Express `5.3.0`, JavaScript (ESM) |
| Database / ORM | PostgreSQL `18.2`, Prisma `7.10.1` (`@prisma/client` + `@prisma/adapter-pg`), `pg` `8.23.1` |
| Queue / Cache | Redis (WSL2 Ubuntu `v7.0.15` locally on `127.0.0.1:6379`), BullMQ `6.9.0`, `ioredis` `6.2.0` |
| Security / Validation | `bcrypt` `6.0.0` (cost 12), `jsonwebtoken` `9.0.3`, `cookie-parser` `1.4.7`, `helmet` `9.0.0`, `cors` `2.8.6`, `express-rate-limit` `8.7.6`, `zod` `4.6.7` |
| Crawling / Extraction | `cheerio` `1.2.0` (MIT), `robots-parser` `3.1.2` (MIT), `playwright` `1.66.1` (Apache-2.0, conditional SPA fallback) |
| AI Provider | **Sarvam ONLY** — model `sarvam-105b`, V2 `/v2/chat/completions`, `api-subscription-key` header |
| Logging | `pino` `10.4.0`, `pino-pretty` `13.2.0` |
| Testing | `vitest` `5.1.2`, `supertest` `7.3.2`, `@playwright/test` `1.66.1` |

**Notable dependency notes:**
- `server/prisma.config.ts` requires Prisma `7.10.1` — **do not upgrade to Prisma 8**.
- `client/src/assets/briefberry.png` and `client.zip` in repo root appear leftover/unreferenced.
- `server/src/modules/ai/prompts/businessProfile.v1.js` is superseded by `businessProfile.v2.js` (kept for reference).
- `client/package.json` includes `shadcn`, `@base-ui/react`, and `@fontsource-variable/geist` from the `Text3DFlip` install; the app's official font is **Fustat** (loaded via Google Fonts in `tokens.css`).

---

## 4. Feature Implementation Status

| Module / Feature | Status | Frontend Files | Backend Files | Verification |
| --- | --- | --- | --- | --- |
| **M00** Foundation (API, Vite, DB, Redis/BullMQ, Zod env, Pino logs, CI) | **Fully implemented and verified** | `client/` shell | `config/*`, `middleware/*`, `routes/*`, `queues/*`, `workers/*`, `.github/workflows/ci.yml` | Vitest (`env`, `health`, `middleware`), `npm run check`, `prisma validate` |
| **M01** Auth, Users, Orgs, Memberships, Invitations, RBAC, Tenant Isolation, Audit | **Fully implemented and verified** | `AuthViews.jsx`, `AuthLayout.jsx`, `AuthContext.jsx`, `WorkspaceSettingsView.jsx`, `MembersView.jsx`, `InvitationsView.jsx`, `AuditLogView.jsx` | `modules/auth/*`, `users/*`, `organizations/*`, `memberships/*`, `invitations/*`, `permissions/*`, `audit/*` | `permissions.test.js`, `m01-t006.spec.js` (8/8 earlier; note selector drift below) |
| **M02** Multi-page Website Intelligence & SPA Fallback | **Fully implemented and verified** | `BusinessProfileView.jsx`, `OnboardingFlow.jsx` | `urlSafety.js`, `htmlExtractor.js`, `browserRenderer.js`, `crawler.js`, `websiteAnalysis.queue.js`, `websiteAnalysis.worker.js` | `urlSafety.test.js` (7/7), `crawler.test.js` (7/7), live Attendify & Cal.com runs |
| **M02** Sarvam Profile Extraction, Edit, Confirm Claims, Approve & Source History | **Fully implemented and verified** | `BusinessProfileView.jsx`, `OnboardingFlow.jsx` | `ai.gateway.js`, `sarvam.adapter.js`, `businessProfile.v2.js`, `businessProfile.{repository,service,routes}.js` | `businessProfileAi.test.js` (8/8), `businessProfileIntegrity.test.js` (5/5), `m02-v2-business-profile.spec.js` (5/5) |
| **M03-T001** ICP Schema + Composite FKs + Immutability Trigger | **Fully implemented and verified** | — | `schema.prisma`, migrations `20261226095050` & `20261226100600` | `icpSchema.test.js` (5/5), live PG negative FK & trigger tests |
| **M03-T002** ICP CRUD, Versioning, Activate, Archive APIs | **Fully implemented and verified** | — | `modules/icps/*`, `permissions.js`, `app.js` | `icps.test.js` (4/4), live PG 5-way concurrency test (`[1..6]`) |
| **M03-T003** AI-Suggested ICPs + Evidence Integrity Hardening | **Fully implemented and verified** | — | `icpSuggestion.v1.js`, `icpSuggestion.ai.js`, `icp.service.js`, `icp.routes.js` | `icpSuggestion.test.js` (6/6), live Sarvam smoke test (`anyUserConfirmed: false`) |
| **M03-T004** ICP Management, Editor, History, Filter Mapping UI | **Fully implemented and verified** | `IcpsView.jsx`, `icpProviderMapping.js`, `WorkspaceApp.jsx` | Reuses `/api/v1/icps` | `m03-t004-icps.spec.js` (4/4), `eslint`, `vite build` |
| **Homepage** (`/`) Marketing Hero | **UI implemented (static CTA)** | `HomePage.jsx`, `Navbar.jsx`, `HeroSection.jsx`, `WebsiteInput.jsx`, `SocialProof.jsx`, `HeroBackdrop.jsx`, `CubeTexture.jsx` | — | Visually verified; hero URL does not yet hand off to `/signup` onboarding |
| **Workspace Shell** (Sidebar + Topbar + Real URLs) | **Implemented, visually verified via build** | `WorkspaceSidebar.jsx`, `WorkspaceTopbar.jsx`, `WorkspaceApp.jsx`, `App.jsx` | — | `eslint` + `vite build` (0 errors, 2,730 modules) |
| **M04–M14** Lead Discovery, Signals, Enrichment, Scoring, Agents, Copy, Outreach, Inbox, CRM, Analytics, Billing | **Planned but not started** | — | — | Not started |

---

## 5. Frontend & Design System

### Routes (`client/src/App.jsx`)
- Public: `/` (`HomePage`)
- Unauthenticated: `/login`, `/signup` / `/register`, `/forgot-password`, `/reset-password?token=...`
- Authenticated: `/accept-invite?token=...`, `/workspace` (alias for `/business-profile`), `/business-profile`, `/icps`, `/settings`, `/members`, `/invitations`, `/audit`, `/onboarding`

### Design Tokens (`client/src/styles/tokens.css` + `client/tailwind.config.js`)
- **Colors:** Brand Violet `#6246E5` (`--color-brand`), Strong `#4A32C0`, Soft `#F3F0FF`, Tint `#E9E4FF`, Electric Lime `#D6FA87`, Ink `#201B30`, Secondary `#4A4560`, Muted `#5B5670`, Borders `#E6E0FF` / `#CFC4FA`, Surface `#FFFFFF`.
- **Typography:** `Fustat` (`font-heading`, `font-body`).
- **Assets:** `briefberry-logo.png` (full transparent wordmark), `briefberry-icon.png` (compact `"b"` mark for collapsed sidebar).
- **Sidebar & Topbar:** Smooth `300ms cubic-bezier(0.22,1,0.36,1)` collapsible sidebar (`248px` ↔ `74px`) with `rounded-xl` nav pills, pure white workspace dropdown containing `+ New workspace`, borderless collapse toggle, `lucide-react` icons, and sticky `60px` topbar with breadcrumb, search input decoration, notification bell, and user initials pill. Main workspace canvas is pure `#FFFFFF`.

### UI / UX Notes
- Topbar `Search workspace (⌘K)` and notification bell are **visual placeholders** (no search palette or notifications backend yet).
- Hero `WebsiteInput` validates URL client-side only; it does not yet pass the URL into signup/onboarding.
- Older Playwright E2E specs (`m01-t006.spec.js`, `m02-v2-business-profile.spec.js`, `m03-t004-icps.spec.js`) still query the previous native `select.org-select` — update them to interact with the new custom white workspace dropdown button.

---

## 6. Backend & Complete API Inventory

Base prefix: `/api/v1` (mounted in `server/src/app.js`).

| Method | Path | Auth / Permission | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | API liveness check |
| `GET` | `/db-health` | Public | PostgreSQL + Prisma write check (`HealthCheck`) |
| `GET` | `/redis-health` | Public | Redis ping & latency |
| `GET` | `/queues/health` | Public | BullMQ queue health |
| `POST` | `/jobs/test` | Public (dev infra) | Enqueue M00 test job |
| `GET` | `/jobs/test/:jobId` | Public (dev infra) | Inspect M00 test job status |
| `POST` | `/auth/register` | Public (rate-limited) | Register user + optional initial org |
| `POST` | `/auth/login` | Public (rate-limited) | Login, set HTTP-only cookies |
| `POST` | `/auth/refresh` | Refresh cookie (rate-limited) | Rotate refresh token |
| `POST` | `/auth/logout` | Cookie | Revoke refresh family & clear cookies |
| `POST` | `/auth/forgot-password` | Public (rate-limited) | Issue single-use hashed reset token |
| `POST` | `/auth/reset-password` | Public (rate-limited) | Reset password & revoke sessions |
| `GET` | `/auth/me` | `requireAuth` | Current user + active org memberships |
| `GET` | `/organizations` | `requireAuth` | List caller's organizations |
| `POST` | `/organizations` | `requireAuth` | Create org + `OWNER` membership |
| `GET` | `/organizations/:organizationId` | `org:read` | Org detail |
| `PATCH` | `/organizations/:organizationId` | `org:update` | Update name/timezone/locale/preferences |
| `GET` | `/organizations/:organizationId/members` | `members:read` | List members |
| `PATCH` | `/organizations/:organizationId/members/:membershipId` | `members:update_role` | Change role (anti-escalation) |
| `DELETE` | `/organizations/:organizationId/members/:membershipId` | `members:remove` | Remove member (cannot remove `OWNER`) |
| `GET` | `/organizations/:organizationId/invitations` | `invitations:read` | List invitations |
| `POST` | `/organizations/:organizationId/invitations` | `invitations:create` | Create hashed single-use invite |
| `POST` | `/organizations/:organizationId/invitations/:invitationId/revoke` | `invitations:revoke` | Revoke pending invite |
| `GET` | `/organizations/:organizationId/audit-logs` | `audit:read` | Paginated org audit logs |
| `POST` | `/invitations/accept` | `requireAuth` | Accept invitation token |
| `POST` | `/business-profile/analyze` | `business_profile:edit` | Queue async website analysis (`202`) |
| `GET` | `/business-profile` | `business_profile:read` | Profile, sources, versions, latest job |
| `GET` | `/business-profile/approved-context` | `business_profile:read` | Complete immutable approved snapshot (`409` if unapproved) |
| `PUT` | `/business-profile` | `business_profile:edit` | Save edits (all 14 fields + claims + `USER_CONFIRMED`) |
| `POST` | `/business-profile/approve` | `business_profile:approve` | Create immutable `approvedSnapshot` & version |
| `POST` | `/icps/suggest` | `icp:create` | Generate 3–5 distinct `DRAFT` + `AI_SUGGESTED` ICPs via Sarvam |
| `POST` | `/icps` | `icp:create` | Create manual ICP + initial immutable `v1` snapshot |
| `GET` | `/icps` | `icp:view` | Paginated org-scoped ICP list (`?status=&page=&limit=`) |
| `GET` | `/icps/:id` | `icp:view` | Single ICP + `activeVersion` |
| `PUT` | `/icps/:id` | `icp:update` | Concurrency-safe update → new immutable version (`FOR UPDATE`) |
| `POST` | `/icps/:id/activate` | `icp:activate` | Activate specific own `versionId` (composite FK enforced) |
| `POST` | `/icps/:id/archive` | `icp:archive` | Archive ICP, detach `activeVersionId`, preserve history |
| `GET` | `/icps/:id/versions` | `icp:view` | Paginated immutable version history |
| `GET` | `/icps/:id/versions/:versionId` | `icp:view` | Single immutable snapshot |

*Organization context on `/business-profile` and `/icps` is derived from `X-Organization-Id` header and strictly verified against active `Membership` in PostgreSQL.*

---

## 7. Database & Data Architecture

**Engine:** PostgreSQL 18.2 · **ORM:** Prisma `7.10.1` (`@prisma/adapter-pg`).  
**Migrations (6 applied):**
1. `20261222121336_init` (`HealthCheck`)
2. `20261223064739_add_user_model` (`User`)
3. `20261223065556_add_m01_auth_orgs_tenancy` (`Organization`, `OrganizationSetting`, `Membership`, `Invitation`, `RefreshToken`, `PasswordResetToken`, `AuditLog`)
4. `20261224071852_add_m02_business_profile` (`BusinessProfile`, `BusinessProfileSource`, `BusinessProfileVersion`, `WebsiteAnalysisJob`)
5. `20261226095050_add_m03_icp_schema` (`IcpProfile`, `IcpVersion`, `trg_prevent_icp_version_update` trigger)
6. `20261226100600_add_m03_icp_composite_fks` (composite FKs ensuring `IcpVersion.organizationId == IcpProfile.organizationId` and `IcpProfile.activeVersionId` belongs to that exact `IcpProfile`)

```mermaid
erDiagram
    User ||--o{ Membership : has
    Organization ||--o{ Membership : has
    Organization ||--o| OrganizationSetting : has
    Organization ||--o{ Invitation : sends
    Organization ||--o{ AuditLog : records
    User ||--o{ RefreshToken : owns
    User ||--o{ PasswordResetToken : owns
    Organization ||--o| BusinessProfile : owns
    BusinessProfile ||--o{ BusinessProfileSource : cites
    BusinessProfile ||--o{ BusinessProfileVersion : versions
    BusinessProfile ||--o{ WebsiteAnalysisJob : analyzed_by
    Organization ||--o{ IcpProfile : owns
    BusinessProfile ||--o{ IcpProfile : informs
    IcpProfile ||--o{ IcpVersion : versions
    IcpProfile }o--o| IcpVersion : activeVersion
```

**Important deletion note:** Because `IcpProfile.activeVersionId` uses composite FK `ON DELETE NO ACTION`, deleting an `Organization` or `IcpProfile` that has `activeVersionId` set requires setting `activeVersionId = null` first.

---

## 8. Authentication & Security

- **Passwords:** `bcrypt` cost factor 12 (never returned in API responses).
- **Sessions:** Short-lived JWT access token (`15m`) + rotating hashed refresh token (`7d`) in HTTP-only `bb_access` / `bb_refresh` cookies (`SameSite=Lax`, `Secure` configurable via `COOKIE_SECURE`). Reuse detection revokes the entire token family.
- **RBAC Matrix (`server/src/modules/permissions/permissions.js`):**
  - `OWNER`: all permissions including `org:delete`.
  - `ADMIN`: all except `org:delete`.
  - `MANAGER`: `org:read`, `members:read`, `invitations:{read,create}`, `workspace:manage`, `business_profile:{read,edit}`, `icp:{view,create,update}`.
  - `MEMBER`: `org:read`, `members:read`, `business_profile:read`, `icp:view`.
- **Rate limiting:** `authRateLimiter` and `passwordResetRateLimiter` via `express-rate-limit`.
- **Logging redaction:** Pino never logs API keys, passwords, cookies, or authorization headers.
- **SSRF protection (`urlSafety.js` + `browserRenderer.js`):** blocks non-HTTP(S), localhost, RFC1918, link-local, metadata IPs, and validates redirects/subresources.
  - **Known production risk [MEDIUM]:** Chromium performs its own DNS resolution after `page.route()` validates the hostname. Production deployments **must** add container/VPC egress firewall rules blocking private/metadata IP ranges.
- **AI safety:** untrusted website content & approved business context are fenced inside XML delimiters; strict Zod validation; AI **cannot** fabricate `USER_CONFIRMED` claims.

---

## 9. AI & Automation Architecture

- **Provider:** **Sarvam ONLY** (`server/src/modules/ai/adapters/sarvam.adapter.js`).
  - Endpoint: `https://api.sarvam.ai/v2/chat/completions`
  - Auth header: `api-subscription-key`
  - Model: `sarvam-105b` (reasoning model — always pass `response_format: { type: "json_object" }` and high `max_tokens` ≥ `4096` so reasoning tokens don't consume the JSON output).
- **M02 Extraction (`businessProfile.v2.js` + `ai.gateway.js`):**
  - Multi-page adaptive crawl (`robots-parser` + `sitemap.xml` + `apex ↔ www` canonical redirect handling + prioritized internal links + conditional Playwright SPA fallback + boilerplate/paragraph dedupe).
  - Controlled chunking (`AI_CHUNK_MAX_CHARS=14000`), deterministic merge, `maxTokens: 6144`, 1 JSON-repair retry, secondary chunk skip on transient failure if chunk 1 succeeded.
- **M03 ICP Generation (`icpSuggestion.v1.js` + `icpSuggestion.ai.js`):**
  - Reads `approvedSnapshot` (never re-crawls).
  - Generates 3–5 distinct ICPs (`DRAFT`, `AI_SUGGESTED`, immutable `v1` snapshot).
  - Evidence sanitizer strictly blocks AI-fabricated `USER_CONFIRMED`, verifies `SOURCE` URLs against approved context, caps unverified confidence, never upgrades confidence.
- **No fake production fallbacks:** missing `SARVAM_API_KEY` throws a clear configuration error.

---

## 10. External Integrations

| Integration | Status | Notes |
| --- | --- | --- |
| Sarvam (`sarvam-105b`) | **Active** | `SARVAM_API_KEY`, V2 chat completions |
| Apollo (`INT-01`) | To Evaluate | Planned for M04 Lead Discovery |
| People Data Labs (`INT-02`) | To Evaluate | Planned for M04 Lead Discovery |
| ZeroBounce (`INT-04`) | To Evaluate | Planned for M06 Email Verification |
| Gmail / Microsoft Graph (`INT-07`/`08`) | To Evaluate | Planned for M10/M11 Outreach & Inbox |
| Razorpay / Stripe (`INT-09`/`10`) | To Evaluate | Planned for M14 Billing |

---

## 11. Environment & Local Development

- **Prerequisites:** Node.js 22+ (24 locally), PostgreSQL 18.x, Redis (WSL2 Ubuntu on Windows), Playwright Chromium (cached automatically by `playwright`).
- **Env configuration:** copy server keys from `.env.example` into `server/.env`. **Never commit `server/.env` or print secret values.**
- **Install & DB setup:**
  ```powershell
  cd E:\tars\briefberry\server && npm ci && npx prisma migrate deploy && npx prisma generate
  cd E:\tars\briefberry\client && npm ci
  ```
- **Run locally (4 terminals):**
  1. **Redis (WSL2 Ubuntu — keep open):** `wsl -d Ubuntu` → `sudo service redis-server restart && redis-cli ping`
  2. **API (`:5000`):** `cd server && npm run dev`
  3. **Worker:** `cd server && npm run worker:dev`
  4. **Frontend (`:5173`):** `cd client && npm run dev`
- **Reset local dev DB:** `cd server && npx prisma migrate reset --force` *(dev only!)*
- **Checks & Tests:**
  - `server`: `npm run check`, `npx prisma validate`, `npm test` (11 suites / 68 tests)
  - `client`: `npm run lint`, `npm run build`, `npx playwright test`
- **Common Windows quirk:** WSL2 may drop the `127.0.0.1:6379` relay when no Ubuntu terminal is open; keeping `wsl -d Ubuntu` open resolves `ECONNREFUSED`.

---

## 12. Deployment & Production Readiness

- **Status:** Local development only (not deployed to production).
- **CI (`.github/workflows/ci.yml`):** runs `client` `npm ci && npm run build` and `server` `npm ci && prisma validate && npm run check && npm test` on push/PR to `main`.
- **Gaps before production:** hosting/container setup (API + separate worker + Redis + Postgres), egress firewall for Chromium SSRF/DNS rebinding, automated DB backups & restore drill (`QA-020`), Sentry/monitoring (`INT-11`), production `COOKIE_SECURE=true`, CSRF origin hardening for cookie auth, real password-reset/invitation email delivery (currently invite URL is returned in API response for dev testing).

---

## 13. Git & Development History

- **Branch:** `main`
- **Commits:**
  - `9251b96` `chore: initialize project structure`
  - `b994586` `feat(foundation): complete M00 engineering foundation`
  - `0dae870` `feat(m01): complete auth, orgs, RBAC, tenant isolation, audit logs & Playwright E2E & configure Tailwind v3 design tokens, official homepage & split-screen auth UI`
- **Uncommitted / untracked work:** All **M02**, **M03**, `docs/AI_Sales_Marketing_Master_Development_Tracker.xlsx`, workspace modularization, sidebar/topbar UI polish, and `client.zip` are currently **uncommitted** on `main`.

---

## 14. Technical Debt & Known Issues

1. **[MEDIUM] Playwright E2E selector drift:** `m01-t006.spec.js`, `m02-v2-business-profile.spec.js`, and `m03-t004-icps.spec.js` expect native `select.org-select`, which was replaced by a custom white dropdown button in `WorkspaceSidebar.jsx`.
2. **[MEDIUM] Topbar Search (`⌘K`) & Notification Bell:** visual-only placeholders in `WorkspaceTopbar.jsx`.
3. **[MEDIUM] Attendify latest local crawl:** screenshot showed `1 fetched / 6 failed` during the user's latest run (likely transient Playwright/site timeout or rate-limit — investigate logs on `/business-profile`).
4. **[MEDIUM] Chromium DNS-rebinding risk:** add OS/VPC egress firewall rules before production.
5. **[LOW] Homepage hero → Signup handoff:** entering a URL on `/` does not prefill Onboarding Step 2.
6. **[LOW] Clean up unreferenced assets:** `client.zip` and `client/src/assets/briefberry.png`.
7. **[LOW] Tracker drift:** `docs/AI_Sales_Marketing_Master_Development_Tracker.xlsx` still marks M02/M03 tasks as `Not Started` and lists OpenAI/Anthropic instead of Sarvam `sarvam-105b`.
8. **[LOW] `pg` deprecation warning:** concurrent `Promise.all` queries in `findBusinessProfileByOrg` emit a harmless `pg@8` deprecation warning.

---

## 15. Key Historical Decisions

- **JavaScript ES modules only** (no TypeScript migration, no Next.js, no NestJS, no microservices, no Kubernetes, no RabbitMQ).
- **Prisma pinned at `7.10.1`** with `@prisma/adapter-pg` (do not upgrade to 8).
- **Sarvam `sarvam-105b` ONLY** (no OpenAI/Anthropic/Gemini).
- **Local Redis via WSL2 Ubuntu** (not Docker or cloud Redis for local dev).
- **Strict provenance:** AI can never fabricate `USER_CONFIRMED`; M02 `approvedSnapshot` and M03 `IcpVersion` are immutable.
- **No fake demo pages** (`Overview`, `Demo Mode`, `Reset Demo Data`) in the real workspace UI.

---

## 16. Current Development Checkpoint & Prioritized Plan

**Current position:** M00, M01, M02, and M03 are complete. Workspace UI was just modularized into real URL routes with a refined collapsible sidebar, sticky topbar, and pure white background.

- **P0 (Before M04):**
  1. Update the 3 Playwright E2E specs for the new custom workspace dropdown in `WorkspaceSidebar.jsx` and re-run them.
  2. Investigate why the user's latest local Attendify crawl returned `1 fetched / 6 failed`.
  3. Commit the verified M02 + M03 + UI modularization work on `main` (with explicit user approval).
- **P1 (Next Module — M04 AI Lead Discovery):**
  - `M04-T001`: Canonical company, contact, and lead models.
  - `M04-T002`: Natural-language search parser.
  - `M04-T003`: Provider-independent discovery adapter contract.
  - `M04-T004`: Evaluate Apollo (`INT-01`) / People Data Labs (`INT-02`) with live sandbox evidence (`DEC-03`).
  - `M04-T005`: Async provider search, normalization, dedupe, `icpVersionId` link.
  - `M04-T006`: Search results, saved lists, CSV import/export UI.
- **P2:** Production egress firewall, email delivery (invites & password resets), DB backup/restore drill, Sentry monitoring, update Excel tracker.
- **P3:** Wire `⌘K` command search, notifications, homepage URL → onboarding handoff, ICP snapshot visual diff viewer, tag/chip inputs in ICP editor.

---

## 17. Architecture & Workflow Diagrams

```mermaid
flowchart LR
    Browser["React + Vite Client (:5173)"] -->|"HTTP-only Cookies + X-Organization-Id"| API["Express 5 API (:5000)"]
    API --> PG["PostgreSQL 18.2 (Prisma 7.10.1)"]
    API --> Redis["Redis 7 (127.0.0.1:6379)"]
    Redis --> Worker["BullMQ Worker Process"]
    Worker --> Crawler["Adaptive Crawler (HTTP + Playwright SPA)"]
    Worker --> Sarvam["Sarvam AI (sarvam-105b V2)"]
    API --> Sarvam
    Worker --> PG
```

```mermaid
sequenceDiagram
    participant U as User Browser
    participant API as Express API
    participant Q as Redis / BullMQ
    participant W as Worker
    participant AI as Sarvam sarvam-105b
    participant DB as PostgreSQL

    U->>API: POST /api/v1/business-profile/analyze
    API->>DB: Create WebsiteAnalysisJob (QUEUED)
    API->>Q: Enqueue website-analysis job
    API-->>U: 202 Accepted
    W->>Q: Pick up job
    W->>W: SSRF-safe crawl + Playwright SPA fallback
    W->>AI: Extract 14 fields + claims (business-profile-v2)
    W->>DB: Save DRAFT + upsert sources + version snapshot
    U->>API: PUT /api/v1/business-profile (edit + USER_CONFIRMED)
    U->>API: POST /api/v1/business-profile/approve
    API->>DB: Save immutable approvedSnapshot
    U->>API: POST /api/v1/icps/suggest
    API->>AI: Generate 3-5 ICPs from approvedSnapshot
    API->>API: Sanitize (block AI USER_CONFIRMED, verify URLs)
    API->>DB: Save DRAFT + AI_SUGGESTED IcpProfiles & v1 IcpVersions
```

---

## 18. Codex Development Guardrails

- Inspect actual code before trusting docs or comments.
- Keep JavaScript ES modules only; never migrate to TypeScript, Next.js, or NestJS.
- Keep Prisma at `7.10.1`; do not rewrite applied migrations or use destructive DB commands without explicit user confirmation.
- Use **Sarvam `sarvam-105b` ONLY** — never introduce OpenAI/Anthropic without explicit founder approval.
- Never allow AI output to set `USER_CONFIRMED`; never bypass `requireAuth` / `requireOrganizationMembership` / `requirePermission`.
- Never expose or commit secrets (`server/.env`).
- Preserve the official Briefberry design tokens (`Fustat`, `#6246E5`, `#201B30`, `#D6FA87`, `#E6E0FF`, pure white workspace bg).
- Do not commit or push without explicit user permission.
- Always verify changes with `server`: `npm run check`, `npx prisma validate`, `npm test`, and `client`: `npm run lint`, `npm run build`, and Playwright E2E where relevant.
