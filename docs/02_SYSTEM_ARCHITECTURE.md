# 02 --- System Architecture

## Architecture decision

Use a **modular monolith**: one Express codebase organized by business
module, with separately runnable BullMQ worker processes using the same
code. This is easier to build and operate than microservices while
keeping boundaries clear. Do not add Kubernetes or split services for
MVP.

## Logical architecture

``` text
React + Vite browser
       | HTTPS / JSON
Nginx reverse proxy
       |
Node.js + Express API
  | Auth / Organizations
  | Business profile / ICP
  | Discovery / Leads / Enrichment / Signals / Scoring
  | Agents / Campaigns / Sequences / Mailboxes / Inbox
  | CRM / Analytics / Billing
  |
PostgreSQL (Prisma) ---- Redis (BullMQ)
                              |
                       Worker processes
               discovery / enrichment / AI / campaign
                   mailbox sync / reply / analytics
                              |
                  External provider adapters
           Apollo/data APIs / LLM / Gmail / Microsoft
             email delivery / verification / payments
```

## Responsibilities

**Frontend:** React + Vite + JS; feature-oriented routes/components;
central API client; loading/empty/error states. No provider secrets in
browser.

**Express API:** authenticate, authorize, validate, apply business
rules, persist data and enqueue long-running work. Controllers should be
thin; services own business logic; repositories use Prisma.

**Workers:** perform discovery, enrichment, AI processing, campaign
execution, mailbox sync, reply processing and analytics aggregation.
HTTP requests should not wait for long-running work.

**PostgreSQL:** source of truth for users, organizations, leads,
campaigns, messages, CRM, usage and audit records.

**Redis:** BullMQ execution, short-lived locks/cache. Redis is not the
source of truth for billing or business state.

## Suggested backend structure

``` text
backend/src/
  app.js
  server.js
  config/
  middleware/        # auth, permissions, validation, rate limits, errors
  modules/
    auth/ organizations/ business-profile/
    leads/ discovery/ enrichment/ signals/ scoring/
    agents/ campaigns/ sequences/ mailboxes/ inbox/
    crm/ analytics/ billing/
  providers/
    discovery/ enrichment/ email/ llm/ search/
  queues/
  workers/
  shared/            # logger, errors, utilities
  database/
backend/prisma/
frontend/
docker-compose.yml
```

## Provider adapter rule

Business logic calls an internal interface, never vendor-specific
response fields. Example operations: `searchPeople(criteria)`,
`searchCompanies(criteria)`, `enrichContact(contact)`,
`verifyEmail(email)`, `sendMessage(message)`. Normalize vendor results
into our own schema and preserve source/provenance. Add a provider only
after validating actual capability and commercial terms.

## Standard request lifecycle

Request → request ID/rate limit → authentication → organization
permission check → schema validation → controller/service → database
transaction → enqueue job if needed → return resource/job ID. Worker
loads authoritative data, performs provider call, validates/normalizes
response, persists result and publishes status update. Socket.IO is
notification only; durable state stays in PostgreSQL.

## Critical workflows

**Discovery:** search criteria → provider adapter → normalize →
deduplicate → save leads/source → optionally enqueue enrichment.

**Enrichment:** reserve usage → select provider → call with timeout/rate
limit → validate fields → save provenance → settle usage → report
result.

**Campaign:** approval → enrollment → due step → check
campaign/contact/mailbox/suppression/sending window → send idempotently
→ persist provider ID → process events/replies → schedule next step only
if still eligible.

**Reply:** webhook/poll → verify and deduplicate → store thread/message
→ classify → stop sequence if needed → notify owner → optionally draft
response.

## Reliability

### M02 document ingestion and Phase 03C OCR

The authenticated business profile document route verifies active membership and edit permission. It accepts a binary body of up to 5 MiB. The existing client uploads up to five files sequentially and sends earlier receipts in X-Document-Ids. The API checks both workspace and uploader when resolving them. Keep the 15 requests per user per minute limit. The two local parser slots include non-OCR uploads. When busy, the service returns an error for explicit retry instead of building a waiting list.

The API forks a parser with no inherited environment and a 192 MiB V8 heap limit. PDF.js first reads native text and painting operations on up to 100 pages. It checks usable word sequences, letter/digit density, repeated characters, replacement and private-use glyphs, failed extraction and painted content. Empty pages without painting skip OCR. An image with at least 250,000 intrinsic pixels and fewer than 60 text tokens can trigger full-page OCR even with a readable caption. This heuristic can miss small labels, text in tiled images and charts on text-heavy pages. Large photographs may cause unnecessary recognition. There is no handwriting, diagram, table or image-file workflow.

Only candidate pages render through @napi-rs/canvas at the configured DPI. Reject oversize rendered dimensions and use PDF.js's 16 million pixel source image limit. Disable active scripting, XFA and annotation rendering. Reject password challenges and encryption metadata. Process scanned pages sequentially with one local English Tesseract worker per PDF. Ignore poor-confidence output and report missing text. Merge normalized lines with native text on the same page, preserving repeated text on distinct pages. All content remains untrusted. AI output validation and user confirmation rules still apply.

The parent process obtains a Redis SET NX PX lease only for documents needing OCR. Release uses a token comparison, with expiry after the remaining budget plus 30 seconds for abnormal exits. Use a shared, non-evicting Redis deployment and identical settings across API replicas. The parent enforces a 30-second inspection watchdog, recognition timeouts and cancellation on disconnect. A hung or crashed parser is terminated and remaining candidates are marked incomplete. No local upload, page image or writable model cache is needed. The JS heap limit does not cap native memory or WebAssembly. Use a dedicated nonprivileged runtime, restricted outbound access, OS resource limits and monitoring. Capacity-test hostile or complex PDFs before public release.

Document receipts reference Redis text and page offsets for 24 hours. The original bytes are discarded. Active job deduplication includes sorted receipt IDs. The server rechecks combined page and time usage on selection and worker read. Failed attempts and new upload batches are separate work, subject to rate and slot limits. Individual document processing stops at 30,000 extracted characters. Partial results require explicit acceptedPartialIds on the analysis request. Clients requesting application/x-ndjson receive readingPage events and a terminal receipt or error. Check the terminal event even on HTTP 200. Other clients retain JSON responses. A website-only job needs neither header nor attachment fields. Page numbers and document source identifiers accompany bounded text in the existing Sarvam prompt. Persisted profile history can retain source names, excerpts, page metadata and generated evidence beyond Redis expiry.

### General recovery

Use database transactions for atomic state changes; transactional outbox
for important DB-to-queue events; idempotency for sends, webhook
processing and credit operations; exponential backoff with jitter;
provider timeouts/concurrency limits; failed-job inspection and safe
replay. Reconcile ambiguous send timeouts before retrying.

## Deployment shape

Local Docker Compose: PostgreSQL + Redis; run frontend/API/worker
locally. Production: Nginx/HTTPS, separate API and worker processes,
backed-up PostgreSQL, Redis configured for queue needs, environment
secrets, migrations, health checks, logs and alerts. A single VPS is an
early deployment option, not high availability.

### CPU OCR deployment

Use Node 22.13+ on the 22 line or Node 24+, and run `npm ci` in server on the target platform with optional native dependencies enabled. Verify that the platform-specific canvas binding loads. The lock pins PDF.js 6.2.108, @napi-rs/canvas 1.2.1, Tesseract.js and tesseract.js-core 7.0.0, and @tesseract.js-data/eng 1.0.0. Canvas and the npm language wrapper use MIT. PDF.js, Tesseract and English trained data use Apache-2.0. Retain their notices. The PDF.js update addresses [GHSA-hq66-cqwq-w95j](https://github.com/advisories/GHSA-hq66-cqwq-w95j). No viewer or scripting manager runs on the server.

Keep the local Node worker script, CPU WASM cores and `server/node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz` in the deployed artifact. Only the lightweight English model loads. The package also includes an unused larger English file. The provider resolves an absolute directory, checks the file and disables writable caching. Missing assets cause an error or an incomplete result. No customer request should access a model CDN. See [Tesseract local installation](https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md). Run `node scripts/benchmarkOcr.js` from server after installation. Its parser preload blocks Node socket connections and fetch while the parent probes the loopback health route.

Configure via .env.example. Defaults are English, one shared slot, 200 DPI, 20 pages, 30 seconds per page, 180 seconds cumulative OCR time, 6 million rendered pixels, 4096 pixels on either axis and confidence 65. These are starting policies. A document first gets a separate 30-second native inspection window. Allow at least 390 seconds for upstream upload requests, permit 5 MiB bodies and disable proxy buffering for scan events. Keep private Redis access and capacity monitoring. Start with 2 vCPUs and 2 GiB for a dedicated API/parser instance, one OCR slot, and separate capacity for Redis, Postgres and the browser crawler. Validate on the actual deployment before increasing concurrency.
