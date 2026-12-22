# 08 --- Implementation Plan

## Build strategy

Deliver a working vertical slice first. Do not build every screen,
provider and agent independently and integrate them at the end.
Estimates are planning ranges, not promises; vendor access and
compliance can change the schedule.

## Milestones

### 0. Engineering foundation

Repo; React/Vite JS; Express JS; Prisma/PostgreSQL; Redis/BullMQ; Docker
Compose; environment config; request IDs; logging; error handling; CI
and migrations. **Exit:** a developer can clone, start dependencies, run
migrations, start app/API/worker and run tests using documented
commands.

### 1. Identity and tenancy

Signup/login, organizations, memberships/roles, authorization
middleware, tenant-scoped repositories and audit foundation. **Exit:**
automated tests prove organization A cannot access organization B data.

### 2. Business profile, ICP and discovery

Business profile UI, website analysis job, editable ICP, lead search
UI/schema, first provider adapter (evaluate Apollo), normalization,
dedupe and saved leads. **Exit:** a test customer can run
provider-backed search, inspect results, sources and costs.

### 3. Enrichment, scoring and signals

Enrichment/verification adapters, field provenance, usage
reserve/settle, rule-based scoring and first supported evidence-backed
signal. **Exit:** retries do not double-charge; score reasons and
verification states visible.

### 4. AI assistance and agents

LLM wrapper, prompt versioning, structured output validation,
research/personalization drafts, agent config/run history, pause/resume,
budget and approval. **Exit:** AI is measured and cannot bypass
authorization or suppression.

### 5. Email and sequences

Mailbox OAuth, token lifecycle, campaigns, sequence builder,
preview/approval, sending worker, sending windows/limits, suppression,
bounce/delivery events. **Exit:** sandbox campaign sends without
duplicates and respects stop conditions.

### 6. Inbox and CRM

Mailbox sync, threads, reply classification, human takeover, stop on
reply/opt-out, contacts/companies/activities/deals. **Exit:** inbound
reply appears in correct conversation and stops follow-ups.

### 7. Analytics, billing and launch hardening

Core funnel/campaign/agent dashboards, usage ledger, payment
integration, permissions/audit, backup/restore, monitoring,
load/security tests, production deployment. **Exit:** production
checklist in document 07 is satisfied.

## Dependency order

``` text
Foundation
  → Auth + Organizations + Tenant Security
  → Business Profile + ICP
  → Lead Discovery
  → Enrichment + Scoring + Signals
  → AI Personalization + Agent Controls
  → Mailbox Integration
  → Campaigns + Sequences + Sending
  → Inbox + Reply Handling
  → CRM + Analytics + Billing
  → Production Hardening
```

## Definition of done for every module

Requirements/user flow documented; UI has loading/empty/error states;
API validates and authorizes; migrations/indexes reviewed; provider
behind adapter; jobs idempotent/observable; unit/integration tests pass;
critical failures tested; audit/usage included where relevant; docs/env
updated.

## First backlog

1.  Repository + Docker Compose.
2.  Prisma schema/migrations.
3.  Auth and organization membership.
4.  Tenant authorization and tests.
5.  Business profile and ICP.
6.  Verify Apollo API access, exact capabilities and cost.
7.  Discovery adapter and contract tests.
8.  Search job, normalization and dedupe.
9.  Enrichment/verification.
10. Usage ledger and idempotency.
11. Scoring and signal evidence.
12. AI wrapper and evaluation set.
13. Mailbox OAuth and sync.
14. Campaign/sequence state machine.
15. Inbox/replies and CRM.
16. Analytics, billing and production hardening.

## Decisions to resolve before affected modules

-   Exact lead discovery and enrichment vendors/plans.
-   Initial launch countries and compliance review.
-   Connected mailbox sending, sending provider, or both.
-   Browser authentication/session strategy.
-   Initial pricing and credit unit.
-   Expected customers, monthly lead volume, concurrent agents and email
    volume.

## Main risks

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  API access/pricing                  Verify before deep integration

  Weak data coverage                  Measure search-to-usable-contact
                                      yield

  Deliverability                      Domain setup, gradual sending,
                                      bounce/complaint monitoring

  LinkedIn restrictions               Permitted APIs/workflows only

  Duplicate sends                     Durable send operation and
                                      reconciliation

  AI hallucinations                   Evidence-linked claims and review

  Tenant leakage                      Scoped queries and negative tests

  Bad unit economics                  Track cost per qualified lead and
                                      meeting
  -----------------------------------------------------------------------
