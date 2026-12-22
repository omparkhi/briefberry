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
