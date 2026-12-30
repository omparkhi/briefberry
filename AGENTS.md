# AGENTS.md — Briefberry Repository Instructions

Read **`DEVELOPMENT_STATUS.md`**, **`BRIEFBERRY_HANDOVER.md`**, and the relevant sections of **`docs/AI_Sales_Marketing_Master_Development_Tracker.xlsx`** before editing. Perform targeted inspections for the current task rather than full repository audits every session.

## Product & Stack
- **Briefberry:** AI-powered B2B Sales & Marketing SaaS (`M00`–`M03` implemented; Phase 03C OCR fallback implemented; Phase 04 onboarding research experience NOT started; `M04` roadmap milestone NOT started).
- **Important distinction:** Implementation phases (e.g., *Phase 03C*, *Phase 03D*, *Phase 04 — Live AI Business Research Experience*) are onboarding subphases inside **M02** — they are **not** the `M04` roadmap milestone (Lead Discovery).
- **Frontend (`client/`):** React `19.3.1` + Vite `8.4.5` + JavaScript (ESM) + Tailwind CSS `3.4.19` + `lucide-react`. Custom History router in `client/src/App.jsx`.
- **Backend (`server/`):** Node.js + Express `5.3.0` + JavaScript (ESM) + PostgreSQL `18.2` + Prisma `7.10.1` (`@prisma/adapter-pg`) + Redis/BullMQ + Zod + Pino.
- **AI:** **Sarvam ONLY** (`sarvam-105b` on `https://api.sarvam.ai/v2/chat/completions`, `api-subscription-key`).

## Non-Negotiable Constraints
1. **JavaScript (ESM) only** for application code. Do not migrate to TypeScript, Next.js, NestJS, microservices, Kubernetes, or RabbitMQ. Leave `server/prisma.config.ts` intact.
2. **Do not upgrade Prisma to v8.** Stay on `7.10.1`.
3. **Do not introduce OpenAI, Anthropic, or other LLM providers** unless explicitly approved by the user.
4. **Never commit, push, or run destructive DB commands** (`prisma migrate reset`, `DROP`, etc.) without explicit user permission.
5. **Never expose or commit secrets** (`server/.env`).
6. **Require explicit user approval** before paid AI API calls, major architectural changes, new dependencies, or starting a new roadmap milestone.

## Development Commands
```powershell
# Redis (WSL2 Ubuntu — keep window open on Windows)
wsl -d Ubuntu
sudo service redis-server restart && redis-cli ping

# Backend API (:5000) & Worker (run in separate terminals)
cd server && npm run dev
cd server && npm run worker:dev

# Frontend (:5173)
cd client && npm run dev

# Verification
cd server && npm run check && npx prisma validate && npm test -- --pool=threads --maxWorkers=1
cd client && npm run lint && npm run build
cd client && npx playwright test
```

## Security & Integrity Rules
- Every org-scoped endpoint must use `requireAuth` → `requireOrganizationMembership` → `requirePermission`.
- Never trust client-provided `organizationId` without verified membership.
- **Claim attribution integrity (`M02-T004`):** Never trust client-submitted `confirmedByUserId`, `confirmedAt`, `originalAiValue`, or `originalAiSourceType`. Require explicit `userConfirmed: true` against a matching stored claim, derive actor/timestamp server-side, and preserve original DB evidence/provenance.
- **AI integrity:** AI output must pass strict Zod validation. **AI must never fabricate `USER_CONFIRMED` claims.** Keep Sarvam mocked in automated tests.
- **Offline OCR constraints (`Phase 03C`):** English printed PDFs only via bundled `@tesseract.js-data/eng` (`cacheMethod: "none"`, no CDN). Run document parsing in the isolated child process (`env: {}`, `192 MB` heap limit) with Redis slot leasing (`briefberry:ocr:slot:*`) and external watchdog timeouts. Original uploaded bytes must be discarded; extracted text is staged in Redis (`86400s` TTL) scoped by `orgId` and `userId`.
- `IcpVersion` rows are **append-only immutable** (enforced by PostgreSQL trigger + composite FKs). Detach `activeVersionId = null` before deleting an `IcpProfile` or `Organization`.
- Keep SSRF protections in `urlSafety.js` and `browserRenderer.js` intact.

## Design System
- Use tokens from `client/src/styles/tokens.css` (`Fustat`, Violet `#6246E5`, Ink `#201B30`, Electric Lime `#D6FA87`, Borders `#E6E0FF`, pure white workspace bg).
- Do not add fake/placeholder pages (`Overview`, `Demo Mode`). Keep sidebar navigation real and modular under `client/src/components/workspace/`.

## Workflow Rules
- Audit only the source files relevant to the requested task before editing.
- Keep changes minimal and scoped to the requested task.
- Do not start the next phase or milestone (e.g. Phase 04 or `M04`) until explicitly approved.
- Report actual test/build output honestly; distinguish previously reported results from newly verified results. Never mark a task complete without evidence.
