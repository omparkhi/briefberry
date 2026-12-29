# Briefberry initial engineering audit

28 December 2026 · main · 0dae870 · working tree included

**Decision requested — repair claim attribution under M02-T004 before discovery.** The working tree reaches MS-02. The handover overstates end-to-end verification. No complete milestone has fresh evidence for all exit conditions. This is a point-in-time assessment. Continue to use the original workbook for scheduling.

## A. Product and customer journey

Briefberry helps B2B founders, agencies and small to mid-market sales and marketing teams turn positioning into qualified prospects and measurable conversations. Teams currently repeat research, reconcile inconsistent contact data and manually coordinate follow-ups. The intended advantage is a traceable path from website evidence to approved targeting, transparent costs and outcomes. Pilot segment and geography remain open.

1. Create a workspace, invite collaborators, analyze a public website, correct claims and approve a reusable business snapshot.
2. Review proposed or manual ideal customer profiles (ICPs), exclusions and unsupported filters. Activate a version. Search licensed sources, save deduplicated leads and review fresh buying signals.
3. Enrich and verify fields with provenance and reserved credits. Explain deterministic scores. Bound scheduled agent actions by permissions, budgets and approvals (MVP 1A through M08).
4. Approve grounded copy, connect mailboxes, schedule sequences with suppression and final eligibility checks, stop on replies or opt-outs and hand conversations to people (1B). Restrict LinkedIn to permitted workflows.
5. Manage contacts, tasks and deals, reconcile outcomes, attribution, subscriptions and usage (1C). Later stages 2–9 cover WhatsApp sales, voice, social publishing, ads, consent-aware B2C, human sales teams, founder assistant and outcome-trained intelligence. None is a current deliverable.

## B. Recovered context and conflicts

Read the root AGENTS.md, BRIEFBERRY_HANDOVER.md, DEVELOPMENT_STATUS.md and README.md. client/README.md is a Vite template. Under docs, the sources were README.md, 01_PRODUCT_AND_REQUIREMENTS.md, 02_SYSTEM_ARCHITECTURE.md, 03_MODULES_AND_PROVIDER_INTEGRATIONS.md, 04_DATABASE_DESIGN.md, 05_API_AND_ASYNC_WORKFLOWS.md, 06_AI_AND_AGENT_DESIGN.md, 07_SECURITY_TESTING_AND_OPERATIONS.md, 08_IMPLEMENTATION_PLAN.md and AI_Sales_Marketing_Master_Product_Engineering_Roadmap.md (v1.0, sections 0–51). No separate master PDF or Word file found. The original plan governs intent, the workbook governs IDs and order, and the following evidence qualifies the handover.

Read AI_Sales_Marketing_Master_Development_Tracker.xlsx through ZIP/XML, including shared strings, formulas and cached dashboard values. No Excel recalculation or write. Owners, dates and evidence links are largely blank. QA notes describe intended checks, not run results.

|Sheet|Finding|
|---|---|
|Engineering Tasks|A2:Q65 contains 64 IDs, 13 Completed at 100%, 51 Not Started at 0%, zero In Progress or Blocked. M00 and M01 account for all 13.|
|Dashboard|A5/C5/E5/G5 agree with task counts. A8 caches 0 because IFERROR(B5/B4,0) references the wrong cells. C5/A5 gives 20.31%. J6:L8 show 13/41 (31.71%), 0/13 and 0/10. Fixed ranges end at row 65.|
|Product Roadmap|All 15 modules and eight later stages show Not Started and 0%, including M00 and M01.|
|Sprints & Milestones|MS-00 through MS-09 all show Not Started and 0%. Each after the first depends on its predecessor. Twelve weeks is aggressive against 11–14 estimated.|
|DB & API|DB-01–03 and API-01–04 exist in substantial form despite Not Started. DB-12 includes existing audit logs only. DB-04–11 and API-05–13 lack their domain implementations.|
|Integrations|INT-01–11 To Evaluate, INT-12 optional, INT-13 blocked pending verification. Apollo and PDL remain candidates. No plan, rights or geography verification inferred.|
|QA & Bugs|QA-001–020 open. Mock evidence touches QA-002, 008 and 018. QA-001 needs leads. QA-020 restore drill unverified.|
|Decisions & Risks|Dashboard E8 counts 18 open items including RISK-01–08 alongside DEC-01–10. DEC-07 remains open despite implemented cookies. DEC-03 requires provider evidence. Duplicate sends and tenant leakage are critical planning risks, not observed incidents.|

The original docs and INT-05/06 propose OpenAI/Anthropic. AGENTS and actual runtime constrain AI to Sarvam. Preserve that restriction. The original foundation calls for Docker Compose, while local instructions rely on WSL Redis. README says Sprint 0 and omits required JWT setup. The implementation plan groups discovery into milestone 2 while the workbook places it in MS-03. M10-T001 depends on later M14-T002, itself dependent on M06-T003. Resolve sequencing before mailbox work. No roadmap changes made.

## C. Implementation and workflow evidence

Lockfiles and manifests show separate npm projects, JavaScript ESM, React 19.3.1, Vite 8.4.5, Tailwind 3.4.19, Express 5.3.0, Prisma 7.10.1 with adapter-pg, BullMQ 6.9.0 and ioredis. Local Node v24.20.0 and PostgreSQL 18.2 confirmed. Redis version and connectivity unverified. Prisma manifests allow caret updates despite the exact-version instruction. Preserve locks and prisma.config.ts.

- **M00** — client/src/main.jsx mounts App.jsx with History navigation and auth context. lib/api.js handles credentialed requests and shared refresh. server/src/app.js mounts /api/v1 routes with request IDs, logging and centralized errors. Zod validates config. Pino redacts configured paths. Health routes check API, PostgreSQL, Redis and queues. POST /jobs/test enqueues a Redis job, workers/index.js runs separately and GET /jobs/test/:jobId exposes status. No live enqueue.
- **M01** — AuthViews and context call /auth for registration, login, refresh, logout, reset and current identity. Auth service stores bcrypt hashes, creates owner membership, rotates hashed refresh tokens and uses short access JWTs with HTTP-only cookies. Reset tokens are hashed and debug output is environment-dependent. WorkspaceApp selects an organization and loads settings, members, invitations and audit views. Organization routes delegate to services and repositories. Invitations use hashed tokens and /invitations/accept. Permission middleware checks authenticated user and active membership using the route or header ID, freezes tenant scope and checks role grants. OWNER, ADMIN, MANAGER and MEMBER differ in management and approval rights. Denials have audit paths. Mock negatives cover selected routes only.
- **M02** — OnboardingFlow and BusinessProfileView submit POST /business-profile/analyze. URL validation precedes asynchronous WebsiteAnalysisJob processing. BullMQ websiteAnalysis.worker invokes businessProfile.service, crawler, HTML extraction and the Sarvam gateway. URL safety pins validated HTTP addresses and checks redirects. Browser fallback filters requests separately. Sarvam uses /v2/chat/completions, api-subscription-key, default sarvam-105b, versioned prompts, chunking, JSON validation and repair. Repository transactions preserve source rows, draft versions and prior approved context. GET /business-profile returns job and profile state. PUT saves edits as draft. POST /approve captures a snapshot. GET /approved-context requires prior approval. The current snapshot can be replaced on reapproval. No equivalent to an ICP update trigger was established for this JSON.
- **M03** — IcpsView loads /icps, creates manually or requests /icps/suggest from approved context. The AI sanitizer checks evidence and strips unsupported confirmation. Drafts require explicit activation. Scoped updates lock the profile before version allocation. History uses /:id/versions and /:id/versions/:versionId. Activation selects an owned version and archive clears the active pointer. UI mapping previews capabilities only. Search assignment, actual provider translation, post-result exclusion enforcement and agent use are future work. Archive is not evidence of reversible deactivation.
- **Persistence** — six migration directories cover baseline, user, tenancy, business profiles, ICP and composite keys. Local catalog shows six finished records, the ICP BEFORE UPDATE trigger and both composite references for tenant and active-version ownership. Three profiles and three versions, zero currently active. No inference about historical activations. Trigger proves update protection exists, not a general delete ban. Detach active pointers before authorized deletion. Clean replay, full drift comparison and concurrency tests remain outstanding.
- **Design review** — preserve tokens.css Fustat, #6246E5, #201B30, #D6FA87, #E6E0FF, white canvas, logo and compact icon, collapsible sidebar, sticky topbar and modular route views. IcpsView has literal badge colors. Check narrow layouts, spacing and keyboard focus visually later. Search and notification affordances and hero URL handoff lack verified workflows. No redesign proposed.

## D. Milestones and task reconciliation

|ID|Focus and exit|Audit status|
|---|---|---|
|MS-00|Foundation — Clean setup and repeatable developer workflow.|Partial, clean setup and Compose outstanding|
|MS-01|Identity and tenancy — Tenant isolation tests pass.|Partial, mock isolation only|
|MS-02|Business profile and ICP — Customer can define and approve an ICP.|Partial, approval integrity and browser gaps|
|MS-03|Discovery — Customer can find and save traceable prospects.|Not started, M04|
|MS-04|Enrichment, signals and scoring — Customer understands data quality, fit and cost.|Not started, M05–07|
|MS-05|Agents and AI — Controlled agents process prospects without unauthorized actions.|Partial shared AI utilities only, M08–09|
|MS-06|Mailbox and outbound — Approved test campaign sends reliably and stops when required.|Not started, M10|
|MS-07|Inbox and replies — Reply appears in correct conversation and prevents inappropriate follow-ups.|Not started, M11|
|MS-08|CRM, analytics and billing — Pilot customer can complete and reconcile full workflow.|Not started, M12–14|
|MS-09|Hardening and pilot — Production readiness checklist passes and pilot evidence supports launch.|Not started, pilot and recovery|

Task evidence is scoped to the stated layer. VERIFIED_COMPLETE means demonstrated at that layer. IMPLEMENTED_UNVERIFIED means acceptance still needs an environment or scenario. PARTIALLY_IMPLEMENTED identifies a concrete gap. No whole task is classified as a mock merely because tests use doubles. M00 has 1/7 verified, M01 1/6, M02 0/4, M03 1/4. M04–14 have zero verified rows. These ratios measure evidence coverage only.

Paths below are relative to client/src/components (workspace views under workspace), server/src (domain files under modules), server/prisma or server/tests. API paths omit /api/v1. M02 and M03 tables refer to the model sets above. For NOT_STARTED, “None” means no corresponding source, mounted endpoint or dedicated persistence identified across the app, modules and schema. The scope and QA note specify remaining work. Dependencies are tracker prerequisites, not proof of a current block. Browser rows require isolated test infrastructure, live integration rows require provider access and rights. No other blocker assumed.

|ID · module|Deliverable|Tracker|Audit|Dependencies|Acceptance|Source · API · data|Evidence or remaining work · tracker QA|
|---|---|---|---|---|---|---|---|
|M00-T001 · M00|Create repository structure and README|Completed|PARTIALLY_IMPLEMENTED|—|A new developer can follow README to run the system.|README.md, client/server manifests|Setup instructions omit current auth requirements. Verify clean checkout and worker startup · Fresh clone setup.|
|M00-T003 · M00|Create Express.js API shell|Completed|VERIFIED_COMPLETE|M00-T001|API starts and health endpoint responds.|src/app.js, routes/health.routes.js · GET /health|health.test passes in Supertest. External listener separate · API smoke test.|
|M00-T005 · M00|Configure Redis and BullMQ worker|Completed|IMPLEMENTED_UNVERIFIED|M00-T003|Worker connects and processes test job.|config/redis.js, queues/test.queue.js, workers/test.worker.js · /jobs/test, /queues/health · Redis|Mock health only. Prove enqueue through completion on isolated Redis · Queue integration test.|
|M00-T007 · M00|Add structured logs, request IDs and CI checks|Completed|IMPLEMENTED_UNVERIFIED|M00-T003|CI fails on broken build/tests and logs trace requests.|middleware/requestId.js, config/logger.js, .github/workflows/ci.yml|middleware.test and workflow inspection. Verify CI failure and nested redaction · CI/log redaction test.|
|M00-T002 · M00|Configure React + Vite JavaScript shell|Completed|IMPLEMENTED_UNVERIFIED|M00-T001|Frontend starts locally without errors.|client/src/main.jsx, App.jsx|Production bundle passes. Verify dev browser startup · Build smoke test.|
|M00-T004 · M00|Configure PostgreSQL and Prisma migrations|Completed|IMPLEMENTED_UNVERIFIED|M00-T003|Migration applies on clean database.|prisma/schema.prisma, migrations, config/prisma.js · PostgreSQL|Six finished migrations. Clean replay outstanding · Migration test.|
|M00-T006 · M00|Add environment validation and .env.example|Completed|IMPLEMENTED_UNVERIFIED|M00-T003|Missing config fails clearly and no secrets committed.|config/env.js, .env.example|env.test passes. Full historical secret review outstanding · Config validation.|
|M01-T001 · M01|Implement users and password hashing|Completed|VERIFIED_COMPLETE|M00-T004|Passwords are never stored in plaintext.|modules/users/password.service.js, auth/auth.service.js · /auth signup and reset · User|bcrypt runtime check plus signup/reset hash write paths · Hash/verify tests.|
|M01-T002 · M01|Build signup, login, logout and reset APIs|Completed|PARTIALLY_IMPLEMENTED|M01-T001|User can register, authenticate and log out.|modules/auth · /auth/* · User, RefreshToken, PasswordResetToken|Session code exists. Verify lifecycle and deliver reset mail · Auth API tests.|
|M01-T003 · M01|Implement organizations and memberships|Completed|IMPLEMENTED_UNVERIFIED|M01-T001|New workspace has owner membership.|modules/organizations, memberships, auth · /organizations · Organization, Membership|OWNER path present. Verify creation transaction · Repository tests.|
|M01-T004 · M01|Implement invitations, roles and permission middleware|Completed|IMPLEMENTED_UNVERIFIED|M01-T003|Unauthorized actions fail server-side.|modules/invitations, permissions · /organizations/:organizationId/invitations, /invitations/accept · Invitation, Membership|permissions.test covers role logic. Exercise invite lifecycle and revoked users · Role matrix tests.|
|M01-T005 · M01|Enforce tenant-scoped access and audit events|Completed|IMPLEMENTED_UNVERIFIED|M01-T004|Cross-tenant reads/writes are denied.|modules/permissions, audit · organization, profile and ICP routes · Membership, AuditLog|Mock tenant negatives pass. Verify real DB boundaries and worker scope · Negative tenant tests.|
|M01-T006 · M01|Build auth and workspace settings screens|Completed|IMPLEMENTED_UNVERIFIED|M01-T002, M01-T004|Core auth/workspace journeys work in browser.|AuthViews.jsx, WorkspaceApp.jsx, workspace/* · M01 APIs and tables|Browser specs stale. Restore browser coverage · Playwright E2E.|
|M02-T001 · M02|Create business profile and source schema|Not Started|IMPLEMENTED_UNVERIFIED|M01-T003|Claims link to source or inferred/unknown state.|prisma/schema.prisma, businessProfile.repository.js · /business-profile · BusinessProfile, BusinessProfileSource, BusinessProfileVersion|Schema and mocked integrity tests. Verify stored provenance across revisions · Schema tests.|
|M02-T002 · M02|Implement safe website validation and analysis job|Not Started|IMPLEMENTED_UNVERIFIED|M02-T001|Unsafe URLs and redirects are rejected.|urlSafety.js, browserRenderer.js, websiteAnalysis.queue.js · POST /business-profile/analyze · WebsiteAnalysisJob, Redis|urlSafety.test passes. Check browser network isolation and job path · SSRF negative tests.|
|M02-T003 · M02|Extract website content and structured profile|Not Started|PARTIALLY_IMPLEMENTED|M02-T002|Analysis async and invalid output rejected and sources retained.|crawler.js, htmlExtractor.js, websiteAnalysis.worker.js, ai.gateway.js · analyze and GET profile · M02 tables|Mock extraction passes. Six navigation failures and incomplete diagnostics · Worker and AI eval.|
|M02-T004 · M02|Build profile review, edit and approval UI|Not Started|PARTIALLY_IMPLEMENTED|M02-T003|Unapproved profile cannot become default AI context.|BusinessProfileView.jsx, OnboardingFlow.jsx, businessProfile.routes.js and repository · PUT profile, POST approve, GET approved-context · M02 tables|Integrity suite passes for normal flows. Fix confirmation trust and verify browser approval · Approval E2E.|
|M03-T001 · M03|Create ICP schema and immutable version snapshots|Not Started|IMPLEMENTED_UNVERIFIED|M02-T001|Searches can reference immutable ICP version.|schema.prisma, both M03 migrations · IcpProfile, IcpVersion|icpSchema.test and live FKs. Verify mutation rejection in isolation and future search link · Schema tests.|
|M03-T002 · M03|Build ICP create/edit/activate APIs|Not Started|VERIFIED_COMPLETE|M03-T001|Multiple ICPs can be created and activated.|icp.routes.js, icp.service.js, icp.repository.js · /icps, /:id, /:id/activate · M03 tables|icps.test exercises multiple profiles, versions and activation at API boundary. Real concurrency unverified · API tests.|
|M03-T003 · M03|Implement AI-suggested ICP from approved profile|Not Started|IMPLEMENTED_UNVERIFIED|M02-T004, M03-T002|Suggestions remain editable and require activation.|icpSuggestion.ai.js, icp.service.js · POST /icps/suggest · BusinessProfile and M03 tables|icpSuggestion.test uses doubles. Verify activation gate and saved suggestions end to end · AI eval.|
|M03-T004 · M03|Build ICP editor and provider filter mapping|Not Started|IMPLEMENTED_UNVERIFIED|M03-T002|User can edit/activate ICP and unsupported filters shown.|IcpsView.jsx, lib/icpProviderMapping.js · /icps and versions · M03 tables|Build passes. Repair E2E and verify unsupported filters in browser · E2E filter tests.|
|M04-T001 · M04|Define canonical company, contact and lead models|Not Started|NOT_STARTED|M01-T003|Provider-specific fields do not leak into canonical model.|None|Create normalized records, source references and tenant-scoped dedupe keys. · Schema tests.|
|M04-T002 · M04|Implement natural-language search parser|Not Started|NOT_STARTED|M03-T002|User can review/edit parsed filters.|None|Convert user query into reviewable canonical search criteria. · Parser eval.|
|M04-T003 · M04|Define discovery provider adapter contract|Not Started|NOT_STARTED|M04-T001|Lead module is provider-independent.|None|Standardize searchPeople, searchCompanies, capabilities and health checks. · Contract tests.|
|M04-T004 · M04|Evaluate first discovery provider and API plan|Not Started|NOT_STARTED|M04-T003|Provider decision backed by account/API test evidence.|None|Verify exact endpoint, API access, geography, data rights, limits and search/reveal distinction. · Sandbox test.|
|M04-T005 · M04|Implement provider adapter, async search and dedupe|Not Started|NOT_STARTED|M04-T004, M00-T005|Search is async and results normalized/deduped and usage not duplicated.|None|Normalize results, queue jobs, persist status, source and timestamps. · Adapter/queue tests.|
|M04-T006 · M04|Build search results, history, saved lists and CSV|Not Started|NOT_STARTED|M04-T005|User can save traceable prospects and invalid CSV rows reported.|None|Show source/freshness and  save results and  import/export with validation. · E2E and CSV tests.|
|M05-T001 · M05|Create canonical buying signal schema|Not Started|NOT_STARTED|M04-T001|Every signal has source and timestamp.|None|Store signal type, evidence URL, published/observed timestamps, provider and confidence. · Schema tests.|
|M05-T002 · M05|Implement signal ingestion, dedupe and expiry|Not Started|NOT_STARTED|M05-T001|Duplicate/stale signals are identified.|None|Ingest supported sources and  consolidate duplicates and expire stale items. · Worker tests.|
|M05-T003 · M05|Build signal feed and routing UI|Not Started|NOT_STARTED|M05-T002|User can filter and route sourced signals.|None|Filter signals and route matched prospects to lists/review. · E2E signal test.|
|M06-T001 · M06|Define enrichment adapter and field provenance|Not Started|NOT_STARTED|M04-T001|Returned email is not automatically verified.|None|Standardize provider lookup and store source, confidence, freshness and verification per field. · Contract/schema tests.|
|M06-T002 · M06|Evaluate enrichment and verification vendors|Not Started|NOT_STARTED|M06-T001|Selection supported by sample cohort and account evidence.|None|Verify plan entitlements, reveal charges, field coverage, data retention and unit cost. · Sandbox test.|
|M06-T003 · M06|Implement usage reservation and settlement ledger|Not Started|NOT_STARTED|M06-T002|Retries cannot double-charge.|None|Reserve expected credits, settle actual use and release unused reservation idempotently. · Concurrency tests.|
|M06-T004 · M06|Build waterfall orchestration|Not Started|NOT_STARTED|M06-T001, M06-T003|Higher-confidence data is not overwritten and failures preserve existing records.|None|Check freshness, call providers in order, validate fields and stop by policy. · Failure/retry tests.|
|M06-T005 · M06|Build single and bulk enrichment UI|Not Started|NOT_STARTED|M06-T004|User can enrich and inspect records.|None|Show missing fields, estimate, source, verification and status. · E2E enrichment test.|
|M07-T001 · M07|Implement deterministic scoring and reason codes|Not Started|NOT_STARTED|M03-T002, M04-T001, M05-T001, M06-T001|Every score has reasons and model version.|None|Score ICP fit, decision-maker fit, data quality, signals and engagement. · Scoring unit tests.|
|M07-T002 · M07|Build score filters and audited manual override|Not Started|NOT_STARTED|M07-T001|User understands score and override changes.|None|Expose score reasons, sorting and manual override history. · E2E scoring test.|
|M08-T001 · M08|Create agent, run, step and approval models|Not Started|NOT_STARTED|M01-T003|Every run has status, steps, actions, errors and usage.|None|Persist configuration, lifecycle, steps, schedules and approvals. · Schema tests.|
|M08-T002 · M08|Implement tool permissions, budgets and lifecycle|Not Started|NOT_STARTED|M08-T001, M01-T004|Agent cannot exceed budget or call unauthorized tools.|None|Enforce allowed tools, run limits, pause/resume and approval gates. · Permission/budget tests.|
|M08-T003 · M08|Implement BullMQ agent scheduler and worker|Not Started|NOT_STARTED|M08-T002, M00-T005|Failed runs inspectable and safely retryable.|None|Execute discovery/research/qualification workflows asynchronously. · Worker tests.|
|M08-T004 · M08|Build agent setup and run history UI|Not Started|NOT_STARTED|M08-T003|User can start, pause and inspect agent.|None|Configure ICP, tools, schedule, budget, approval mode and logs. · E2E agent test.|
|M09-T001 · M09|Build internal AI provider wrapper and usage telemetry|Not Started|PARTIALLY_IMPLEMENTED|M00-T003|Model, prompt version, usage and latency logged.|modules/ai, prompts · profile and ICP only|Shared Sarvam groundwork exists. Complete outreach scope and telemetry · AI wrapper tests.|
|M09-T002 · M09|Implement task-specific context builder and prompt versioning|Not Started|PARTIALLY_IMPLEMENTED|M09-T001|No unnecessary full-database context injection.|modules/ai, prompts · profile and ICP only|Shared Sarvam groundwork exists. Complete outreach scope and telemetry · Prompt regression.|
|M09-T003 · M09|Generate evidence-grounded outreach drafts|Not Started|NOT_STARTED|M09-T002|Unsupported factual claims omitted or flagged.|None|Generate email/message drafts and attach evidence references. · Hallucination eval.|
|M09-T004 · M09|Build template, draft editor and approval UI|Not Started|NOT_STARTED|M09-T003|Draft is editable and approval state enforced.|None|Preview, edit, regenerate and approve drafts. · E2E draft test.|
|M10-T001 · M10|Connect Gmail/Microsoft mailbox OAuth|Not Started|NOT_STARTED|M14-T002|Credentials encrypted and revocable.|None|Implement least-privilege OAuth, encrypted tokens, refresh and revocation. · OAuth tests.|
|M10-T002 · M10|Create campaign, sequence and enrollment models|Not Started|NOT_STARTED|M01-T003|Enrollment retains sequence version.|None|Persist steps, delays, state machine and sequence snapshots. · Schema tests.|
|M10-T003 · M10|Build campaign and sequence editor|Not Started|NOT_STARTED|M10-T002, M09-T004|Campaign review works before launch.|None|Configure target list, sender, messages, schedules, limits and approval. · E2E campaign test.|
|M10-T004 · M10|Implement suppression and final pre-send checks|Not Started|NOT_STARTED|M10-T002|Ineligible contact never receives scheduled send.|None|Check opt-out, reply, mailbox, limits, timezone, approval and campaign state before each send. · Negative tests.|
|M10-T005 · M10|Implement idempotent scheduler, send worker and bounce events|Not Started|NOT_STARTED|M10-T004, M00-T005|Retries never duplicate sends and bounce/complaint stop rules work.|None|Execute steps, reconcile sends, process bounce/complaint events and pause safely. · Send reconciliation tests.|
|M11-T001 · M11|Implement mailbox sync and conversation threading|Not Started|NOT_STARTED|M10-T001, M10-T005|Incoming reply appears in correct conversation.|None|Sync messages and correlate threads to leads/campaigns. · Mailbox tests.|
|M11-T002 · M11|Implement reply classification and AI response suggestions|Not Started|NOT_STARTED|M11-T001, M09-T001|Confidence/model stored and uncertain classification safe.|None|Classify positive, negative, neutral, OOO, opt-out, bounce or uncertain. · Classifier eval.|
|M11-T003 · M11|Build unified inbox and human takeover|Not Started|NOT_STARTED|M11-T001, M11-T002|Human can take over and respond.|None|Show threads, lead context, assignment, notes and reply controls. · Inbox E2E.|
|M11-T004 · M11|Implement reply/opt-out sequence stop rules|Not Started|NOT_STARTED|M11-T001, M10-T004|No inappropriate follow-up after stop event.|None|Stop future sequence steps on reply, unsubscribe, bounce or ineligible status. · Negative tests.|
|M12-T001 · M12|Create CRM deals, activities and task models|Not Started|NOT_STARTED|M01-T003, M04-T001|CRM records are tenant-scoped and auditable.|None|Add deal stages, activity timeline, tasks and lead ownership. · Schema tests.|
|M12-T002 · M12|Build CRM APIs, assignment and pipeline stages|Not Started|NOT_STARTED|M12-T001|Lead status changes audited.|None|Create contact/company/activity/deal APIs with pagination and filters. · API tests.|
|M12-T003 · M12|Build contacts, lead detail and pipeline UI|Not Started|NOT_STARTED|M12-T002|User can manage pipeline end-to-end.|None|Create lists, tags, notes, tasks, activity and deal pipeline screens. · E2E CRM test.|
|M13-T001 · M13|Define shared events and metric definitions|Not Started|NOT_STARTED|M10-T005, M11-T001, M12-T002|Metric definitions documented.|None|Define event model and sourced/influenced/touched attribution. · Event contract tests.|
|M13-T002 · M13|Build analytics aggregation and dashboard|Not Started|NOT_STARTED|M13-T001|No double counting and metrics reconcile to events.|None|Aggregate prospecting, campaign, sales, agent and cost metrics. · Aggregation tests.|
|M13-T003 · M13|Build analytics UI and date filters|Not Started|NOT_STARTED|M13-T002|Timezone/date range consistent and coverage disclosed.|None|Display qualified prospects, verification, replies, meetings, opportunities and costs. · Dashboard E2E.|
|M14-T001 · M14|Build provider account and credential management|Not Started|NOT_STARTED|M01-T004|Credentials revocable and access controlled.|None|Manage connected providers, encrypted credentials and revocation. · Security tests.|
|M14-T002 · M14|Implement subscriptions, entitlements and usage view|Not Started|NOT_STARTED|M06-T003|Ledger reconciles to provider operations.|None|Enforce plan limits, credit balance, usage history and alerts. · Ledger tests.|
|M14-T003 · M14|Integrate Razorpay and verify payment webhooks|Not Started|NOT_STARTED|M14-T002|Duplicate webhook cannot double-credit.|None|Implement selected payment flow and idempotent signed webhook handling. · Webhook tests.|
|M14-T004 · M14|Complete production hardening and recovery|Not Started|NOT_STARTED|M00-T007, M01-T005, M10-T004|Production readiness checklist passes.|None|Test backups, restore, alerts, incident runbook, deployment and rollback. · Restore/security/load tests.|

## E. Verification record

Commands below ran in PowerShell with installed dependencies. No installations, live AI, external crawls, migration operations, deployment or application edits. The two DB queries used loopback-only connections with BEGIN READ ONLY and ROLLBACK. The testing commands and read-only probes are reproduced below.

|Directory|Command|Observed result|
|---|---|---|
|root|node -v|v24.20.0|
|server|npm run check|Passed syntax checks for app, workers/index and four config modules. No backend build or type-check script.|
|server|.\node_modules\.bin\prisma.cmd validate|Schema valid|
|server|npm test|First sandbox invocation failed before tests with 11 fork spawn EPERM errors. Authorized retry passed 11 files, 68 tests in 21.95s.|
|server|npm test -- --pool=threads --maxWorkers=2|11 files, 68 passed in 17.36s. Same tests, zero failed or skipped.|
|client|npm run lint|Exit 0|
|client|npm run build -- --write=false|Vite CLI rejected unknown --write. No build from this attempt.|
|client|node --input-type=module -e "import {build} from 'vite';await build({build:{write:false}})"|Production build in memory passed, 2,730 modules in 5.84s. Disk output and serving unverified.|
|client|.\node_modules\.bin\playwright.cmd test --list|17 Chromium cases discovered, 8/5/4 by module. All 17 UNVERIFIED. Specs create users and execute Prisma cleanup including deleteMany. No disposable target established.|

Vitest covers env, middleware, health, permissions, urlSafety, crawler, businessProfileAi, businessProfileIntegrity, icpSchema, icps and icpSuggestion. Supertest exercises routes with doubles. These runs do not validate real Redis, live provider accuracy, a full login session, cross-tenant exports, deployed infrastructure or the reported five-way PostgreSQL test. CI in .github/workflows/ci.yml uses Node 22, npm ci, frontend build and server validation/check/tests. No browser or live infrastructure gate seen.

## F. Risks and P0 investigation

**Critical** — No demonstrated critical incident. Tenant isolation and future duplicate sends remain release gates.

**High**

- **Confirmation attribution** — businessProfile.routes.js lines 28–35 and 138–155 accept confirmation fields. businessProfile.repository.js lines 173–195 and 340–351 prefer submitted actor/time and accept a submitted confirmation flag. An authorized editor can misattribute a claim. icp.routes.js lines 43 and 60 also accept loose evidence records, passed through icp.repository.js. Distinguish editor input from verified provenance. Derive actor and timestamp server-side and validate inherited confirmation against approved claims. This is static evidence of a trust gap, not evidence of AI fabrication or abuse.
- **Operational routes** — app.js, routes/jobs.routes.js and health.routes.js expose test queue operations and a database-writing GET /db-health. Public traffic can consume resources. Restrict diagnostics, disable test jobs outside development and use read-only probes.
- **Browser network isolation** — browserRenderer.js documents independent Chromium DNS resolution after route checks. No deployment firewall evidence. Require outbound network isolation before public crawling. Keep urlSafety.js checks intact.
- **Account recovery** — auth.service.js suppresses debug reset tokens in production without demonstrated delivery. invitation.service.js returns an invite URL. Establish controlled delivery, secure cookie configuration, origin checks and recovery tests before launch.

**Medium**

- **P0-A — browser regression.** Six references in m01-t006.spec.js, two in m02-v2-business-profile.spec.js and one in m03-t004-icps.spec.js use select.org-select. These are the only three discovered specs. WorkspaceSidebar.jsx instead toggles a button with aria-haspopup=listbox and aria-expanded, renders role=option with aria-selected and calls onSelectOrg. WorkspaceApp changes active ID and keys profile/ICP views by organization. Native inputValue/selectOption cannot work here. This proves test drift. Actual switching remains unverified. Expand sidebar, open the trigger, scope by listbox and exact workspace name, assert selection and refreshed content, obtain IDs from authenticated organization responses. Check absent options only after opening. Revisit .badge, settings route assumptions and “+ New workspace” (icon plus separate text). Preserve the member role select. Verify keyboard handling and focus.
- **P0-B — Attendify.** One local COMPLETED job with one extracted page. BusinessProfile.analysisMeta.crawl records seven discovered, one fetched, one rendered, robots loaded and six FETCH_ERROR entries. All six report page.goto timeout at 15,000 ms. crawler.js lines 220–246 reached SPA fallback after HTTP. browserRenderer.js lines 100–107 waits for DOMContentLoaded before the later network-idle wait. Failure occurred before rendered extraction. Discovery worked. No direct evidence of HTTP 429, provider failure, queue loss, malformed URLs or redirect rejection. Network latency, site scripts, blocked resources, redirect chains and contention remain unresolved. No matching independent log or Attendify fixture found. Defaults are eight pages, concurrency three, HTTP 8s, browser 15s and four browser pages. renderedCount increments only after success, so failures and concurrent attempts can exceed the nominal budget. Failed renders reject the page. Queue attempts (three with backoff) do not retry individual misses in a completed job. Add deterministic slow-SPA fixtures, record stage timings and safe status categories, reserve render slots before awaiting, test bounded retries and preserve usable safe HTTP text. Avoid simply increasing timeouts.
- **Operations** — profile service and crawler log URLs. Review query-string redaction in config/logger.js. Verify backup restore, rollback, alerting and worker health. No production deployment established.

**Low** — Dashboard formula and stale tracker labels distort planning. Correct after approval. Review literal UI colors and unreferenced asset candidates separately.

## G. Git and P0-C

main at 0dae870 (M01 and design), following b994586 and 9251b96. Local tracking ref aligned with origin/main, no remote fetch. Before report creation, zero staged, 12 modified tracked files (+941/−498) and 48 untracked files. Git warned about LF/CRLF conversion. Tracked changes cover .env.example, App.jsx route props, WorkspaceApp extraction, index.css, server manifest/lock adding crawler dependencies, schema, app mounts, env, permissions, queue and worker registration.

Untracked work includes the three root instruction/handover files, tracker, client.zip, two brand assets, nine workspace views, mapping helper, two browser specs, three migrations, AI/profile/ICP modules, analysis queue/worker and seven server suites. A tracked-only patch would omit essential imports and migrations. server/.env is ignored and absent from the index. No assurance about archive contents or complete history. Inspect client.zip privately before any staging, check briefberry.png usage, review template placeholders and screen intended changes for secrets. Preserve all work pending explicit commit approval.

## H. Continuation checkpoint

- Last fully verified milestone — none under the requested exit standard. Latest verified task by roadmap order — M03-T002 at the mocked API boundary. Current frontend edge M03-T004 remains browser-unverified.
- Literal first open spreadsheet row — M02-T001. Reconcile existing work before treating it as backlog. Next untouched module starts at MS-03, M04-T001, dependent on M01-T003. Do not rebuild auth, organization middleware, crawler, gateway, approval snapshots, ICP versioning, workspace shell or existing migrations.
- First repair attribution. Then restore browser coverage under M01-T006 across all three specs, investigate the M02-T003 timeout budget, validate in isolated infrastructure and review the Git checkpoint. Discovery provider selection requires DEC-03 before live adapter work. No provider selection is required for canonical modeling.

## I. One proposed next task — M02-T004

Reopen profile review, edit and approval for trustworthy confirmation. The original acceptance rule requires that unapproved data never become default AI context. The following safeguards implement repository provenance rules within that flow.

1. Inspect M02-T003 output and M01 membership, edit and approval grants. Keep ordinary edits and the last approved snapshot available.
2. In businessProfile.routes.js and businessProfile.repository.js use explicit confirmation intent, match the correct stored claim and derive authenticated actor and server time. Preserve original evidence, prevent stale confirmations surviving changed values and keep draft approval separate. Adjust BusinessProfileView.jsx and OnboardingFlow.jsx only as needed for compatibility.
3. Extend businessProfileIntegrity.test.js with attribution, changed claim, stale version, role and tenant cases. Verify prior approved context survives edits until authorized reapproval. Check icpSuggestion.test.js against approved evidence. Run server checks, lint, build and isolated m02-v2-business-profile.spec.js after selector repair. Require no invented confirmation, no lost source history and no draft leakage.
4. Regression risks include legacy saved metadata, repeated edits, duplicate field/source pairs and UI payload compatibility. Review the separate manual ICP evidence boundary before relying on downstream provenance. No implementation or tracker changes authorized here.

## Reproducibility appendix

Exact inspection and verification inputs below supplement the results above. The first Python availability check failed because Python was unavailable. PowerShell XML inspection succeeded. One brace-glob search failed at PowerShell parse time and was repeated with explicit filters. Source searches are static evidence only.

```powershell
# From repository root in a fresh shell
Get-Content BRIEFBERRY_HANDOVER.md,DEVELOPMENT_STATUS.md,AGENTS.md,README.md; Get-ChildItem docs -Recurse -File | Select-Object FullName,Length

# From repository root in a fresh shell
Get-Content C:/Users/Vaishnavi/.codex/plugins/cache/openai-primary-runtime/spreadsheets/26.1130.10127/skills/spreadsheets/SKILL.md,C:/Users/Vaishnavi/.codex/plugins/cache/openai-primary-runtime/documents/26.1130.10127/skills/documents/SKILL.md | Select-String '^#|must|read.only|xlsx'; python -c "import openpyxl"; git status -buall; git log -4 --oneline; git diff --stat; git diff --cached --stat; git check-ignore server/.env; Get-Content BRIEFBERRY_HANDOVER.md -Encoding UTF8 | Select-Object -Skip 295 -First 112

# From repository root in a fresh shell
git status -bu; git log -4 --oneline; Get-Content client/playwright.config.js,server/package.json,client/package.json,.github/workflows/ci.yml; rg 'fetch|prisma\.|redis|mock\(' server/tests -l; Get-Content C:/Users/Vaishnavi/.codex/plugins/cache/openai-primary-runtime/spreadsheets/26.1130.10127/skills/spreadsheets/references/read_only_qna.md -First 15; Get-Content BRIEFBERRY_HANDOVER.md -Encoding UTF8 | Select-Object -Skip 253 -First 42

# From repository root in a fresh shell
rg -n 'mock\(|fetch\(|prisma\.|request\(|lookup\(' server/tests | Select-Object -First 50; rg -n 'org-select|selectOption|page.route|signup|localhost:5000' client/e2e; rg 'aria-|role=|onClick' client/src/components/workspace/WorkspaceSidebar.jsx; rg --files -g '*.md' -g '*.log' -g '*env*' -g '!node_modules' ; node -v

# From repository root in a fresh shell
rg 'mock|fetch|lookup|resolver' server/tests/{crawler,urlSafety,businessProfileAi,icpSuggestion}.test.js; rg -c 'org-select' client/e2e; git ls-files server/.env; Get-Content server/vitest.config.js,server/src/config/env.js; rg -n 'failed|error|status|page|crawl' server/prisma/schema.prisma

# From repository root in a fresh shell
rg 'mock|fetch|lookup|resolver' server/tests -g 'crawler*' -g 'urlSafety*' -g '*Ai*' -g 'icpSuggestion*'; rg -c 'org-select' client/e2e; git ls-files server/.env; Get-Content server/vitest.config.js; rg 'failed|error|status|page|crawl' server/prisma/schema.prisma; rg 'env\.|default\(' server/src/config/env.js; rg 'failed|error|retry|catch|timeout|status|slice' server/src/modules/business-profile/crawler.js; rg 'failed|error|crawl' server/src/workers/websiteAnalysis.worker.js

# From repository root in a fresh shell
rg -c 'org-select' client/e2e; git ls-files server/.env; rg -n 'failedPages|crawl|sources|USER_CONFIRMED|approvedSnapshot' server/src/modules/business-profile/businessProfile.service.js; rg -A23 '^model WebsiteAnalysisJob' server/prisma/schema.prisma; rg -n 'role|require|organizationId' server/src/modules/permissions/permission.middleware.js; Get-Content server/src/modules/users/password.service.js; rg -n 'auth|org|icp|profile|job' server/src/app.js; rg 'org|refresh' client/src/lib/api.js; rg -n 'workspace|switch|setActive' client/src/components/WorkspaceApp.jsx; rg -n 'attendify' -il --hidden -g '!**/.git/**' -g '!**/node_modules/**' -g '!**/dist/**' -g '!*.env'

# From repository root in a fresh shell
rg 'analysisMeta|@@map|snapshot' server/prisma/schema.prisma; rg 'errorCode|message|reason|code =' server/src/modules/business-profile/crawler.js; rg -n 'USER_CONFIRMED|confirmed|approvedSnapshot|transaction' server/src/modules/icps server/src/modules/business-profile 2>$null; Get-Content server/src/routes/jobs.routes.js -First 32; Get-Content server/src/config/logger.js -First 50; Get-Content server/src/modules/auth/auth.service.js | Select-String 'token|hash|production' | Select-Object -Last 20; git diff -U0 server/src/app.js server/package.json client/src/App.jsx; Get-Content client/README.md -First 6

# From repository root in a fresh shell
Set-Location server
@'
require("dotenv").config({quiet:true})
const u=new URL(process.env.DATABASE_URL)
if(!["localhost","127.0.0.1"].includes(u.hostname)||u.pathname!=="/briefberry"||process.env.NODE_ENV==="production"||u.searchParams.has("host"))throw Error("skip")
const c=new (require("pg").Client)({connectionString:u.href,connectionTimeoutMillis:3000})
;(async()=>{await c.connect();await c.query("BEGIN READ ONLY")
for(const q of [`select version()::varchar(30),count(*) from _prisma_migrations where finished_at is not null group by 1`,`select status,"pagesFetched",count(*) from "WebsiteAnalysisJob" where "websiteUrl" ilike '%attendify%' group by 1,2`,`select "analysisMeta"->'crawl' as meta from "BusinessProfile" where "websiteUrl" ilike '%attendify%'`]){
for(const r of (await c.query(q)).rows){if(r.meta){let {failedCount,fetchedCount,discoveredCount,renderedCount,robotsStatus,failedPages}=r.meta; console.log({failedCount,fetchedCount,discoveredCount,renderedCount,robotsStatus,errors:failedPages?.map(f=>[f.errorCode,f.reason?.replace(/https?:\S+/g,"URL").slice(0,80)])})}else console.log(r)}}
await c.query("ROLLBACK")})().catch(e=>console.log(e.code||"unavailable",e.routine)).finally(()=>c.end())
'@ | node; rg 'websiteUrl|analysisMeta' prisma/schema.prisma; rg 'require|router|env' src/routes/jobs.routes.js; rg 'USER_CONFIRMED|approvedSnapshot|FOR UPDATE' src/modules/icps; rg 'CRAWL_' ../.env.example | ForEach-Object {($_ -split '=')[0]}; git ls-files .env; rg 'attempts|backoff' src/queues/websiteAnalysis.queue.js

# From repository root in a fresh shell
rg -n 'renderedPages|browserSession|browser|Promise|fetchPageFn|httpRes' server/src/modules/business-profile/crawler.js; rg -n 'goto|waitUntil|route|timeout|abort' server/src/modules/business-profile/browserRenderer.js; rg -n 'require|router\.|confirmed' server/src/modules/business-profile/businessProfile.routes.js; rg 'require|router\.|evidence' server/src/modules/icps/icp.routes.js; rg 'inviteUrl|production|tokenHash' server/src/modules/invitations/invitation.service.js; rg -n 'select|locator|goto' client/e2e/m01-t006.spec.js | Select-Object -First 25; rg -n 'setActiveOrgId|activeOrgId|key=|useEffect' client/src/components/WorkspaceApp.jsx; rg -n 'model |@@unique' server/prisma/schema.prisma; Get-Content client/src/styles/tokens.css -First 23; rg -n 'prisma|delete|process.env' client/e2e

# From repository root in a fresh shell
Set-Location server
@'
require("dotenv").config({quiet:true})
const u=new URL(process.env.DATABASE_URL)
if(!["localhost","127.0.0.1"].includes(u.hostname)||u.pathname!=="/briefberry"||process.env.NODE_ENV==="production"||u.searchParams.has("host"))throw Error("skip")
const c=new (require("pg").Client)({connectionString:u.href,connectionTimeoutMillis:3000})
;(async()=>{await c.connect();await c.query("BEGIN READ ONLY")
for(const q of [`select tgname,pg_get_triggerdef(oid) from pg_trigger where not tgisinternal and tgrelid='"IcpVersion"'::regclass`,`select pg_get_constraintdef(oid) from pg_constraint where conrelid in ('"IcpVersion"'::regclass,'"IcpProfile"'::regclass) and array_length(conkey,1)>1`,`select count(*) as profiles,count("activeVersionId") as active from "IcpProfile"`,`select count(*) as versions from "IcpVersion"`])console.log((await c.query(q)).rows)
await c.query("ROLLBACK")})().catch(e=>console.log(e.code||"unavailable",e.routine)).finally(()=>c.end())
'@ | node; Get-Content src/modules/business-profile/crawler.js | Select-Object -Skip 226 -First 23; rg -n 'evidence|sanitize|sourceType' src/modules/icps; rg 'it\(' tests/permissions.test.js; rg 'inviteUrl|production' src/modules/invitations; rg 'api|url|log' src/middleware/requestLogger.js; rg 'select|locator' ../client/e2e/m01-t006.spec.js | Select-Object -First 16; node -e "for(const p of ['.','../client'])for(const [k,v] of Object.entries(require(p+'/package-lock.json').packages))if(/^node_modules\/(prisma|react|vite|express|tailwindcss|bullmq)$/.test(k))console.log(k,v.version)"

# From repository root in a fresh shell
Set-Location server; npm test -- --pool=threads --maxWorkers=2

# From repository root in a fresh shell
Get-Content server/src/modules/business-profile/businessProfile.repository.js | Select-Object -Skip 317 -First 43; Get-Content server/src/modules/business-profile/businessProfile.routes.js | Select-Object -Skip 138 -First 24; rg 'onSelect|onSwitch|collapsed|wsMenuOpen' client/src/components/workspace/WorkspaceSidebar.jsx; rg 'production|healthCheck|router\.' server/src/routes/health.routes.js; rg 'hashPassword|passwordHash|OWNER' server/src/modules/auth/auth.service.js; rg 'URL|workspace|badge' client/e2e/m01-t006.spec.js | Select-Object -First 14; git status --porcelain | Group-Object { $_.Substring(0,2) } | Select-Object Name,Count; Set-Location server; node --input-type=module -e "import {hashPassword,verifyPassword} from './src/modules/users/password.service.js';const s=crypto.randomUUID(),h=await hashPassword(s);console.log(h!==s,await verifyPassword(s,h),!(await verifyPassword(s+'x',h)))"

# From repository root in a fresh shell
Add-Type -AssemblyName System.IO.Compression.FileSystem
$z=[IO.Compression.ZipFile]::OpenRead((Get-ChildItem docs/*.xlsx).FullName)
function Read-Part($p){$r=[IO.StreamReader]::new($z.GetEntry($p).Open());[xml]$r.ReadToEnd();$r.Close()}
(Read-Part 'xl/worksheets/sheet1.xml').worksheet.sheetData.row | Select-Object -First 8 | ForEach-Object {$_.c | Where-Object InnerText | ForEach-Object {$_.r+' '+$_.InnerText}}; $z.Dispose(); git ls-files --others --exclude-standard | Measure-Object; rg 'require|router\.' server/src/modules/organizations/organization.routes.js; rg 'attempts|idempotency|queued|QUEUE' server/src/modules/business-profile/businessProfile.service.js; rg -n 'Workspace name|badge|New workspace' client/src/components/workspace client/src/components/WorkspaceApp.jsx

# From repository root in a fresh shell
rg '"/' server/src/modules/auth/auth.routes.js; rg 'it\(' server/tests/icps.test.js; rg 'url|redirect|lookup' server/src/modules/business-profile/urlSafety.js | Select-Object -Last 14; rg 'current|latest|version|approval' server/src/modules/icps/icp.service.js | Select-Object -Last 12; git status --short | Select-Object -First 14

# From repository root in a fresh shell
Get-ChildItem docs/*.md | ForEach-Object {'@@'+$_.Name; Get-Content $_ -Encoding UTF8}

# From repository root in a fresh shell
Add-Type -AssemblyName System.IO.Compression.FileSystem
$z=[IO.Compression.ZipFile]::OpenRead((Get-ChildItem docs/*.xlsx).FullName)
function Read-Part($p){$r=[IO.StreamReader]::new($z.GetEntry($p).Open());[xml]$r.ReadToEnd();$r.Close()}
$s=@();if($z.GetEntry('xl/sharedStrings.xml')){$s=@((Read-Part 'xl/sharedStrings.xml').sst.si|ForEach-Object {$_.InnerText})}
$i=0;foreach($w in (Read-Part 'xl/workbook.xml').workbook.sheets.sheet){$i++;'@@'+$w.name;foreach($row in (Read-Part "xl/worksheets/sheet$i.xml").worksheet.sheetData.row){$a=@(foreach($c in $row.c){if($c.f){'='+$c.f}elseif($c.t -eq 's'){$s[[int]$c.v]}else{$c.InnerText}});($a -join '|').TrimEnd('|')}}
$z.Dispose()

# From repository root in a fresh shell
Set-Location client; npm run lint; "lint $LASTEXITCODE"; node --input-type=module -e "import {build} from 'vite';await build({build:{write:false}})"
```
