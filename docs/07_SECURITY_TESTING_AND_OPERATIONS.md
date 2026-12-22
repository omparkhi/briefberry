# 07 --- Security, Testing and Operations

## Security baseline

**Authentication:** Argon2id or bcrypt with secure settings; short-lived
access session/token; deliberate refresh strategy with
rotation/revocation. For browser apps, consider HttpOnly/Secure/SameSite
cookies and document CSRF protection if cookies are used.

**Authorization:** every API checks user, organization membership and
role. Scope every tenant query by organization. Never trust a
client-supplied organization ID. Workers re-check ownership before
external actions.

**Secrets:** provider keys server-side only. Encrypt OAuth refresh
tokens at rest with a documented key-management/rotation plan. Request
minimum scopes. Never log tokens, passwords or authorization headers.
Support disconnect/revoke.

**Application security:** HTTPS, secure headers, CORS allowlist, rate
limits, request size limits, schema validation, safe ORM usage, output
sanitization, upload restrictions. Website fetching must prevent SSRF:
block private/localhost/link-local/metadata IPs, validate redirects and
DNS resolution.

**Personal data/outreach:** minimize data; maintain source and
retention/deletion rules; support suppression and unsubscribe; review
privacy/electronic marketing/telemarketing requirements for each market.
Publicly accessible data is not automatically lawful for every use.
LinkedIn workflows must comply with current platform terms.

## Testing

**Unit:** scoring, sequence state transitions, suppression, credit
calculations, permissions, provider normalization.

**Integration:** PostgreSQL repositories/transactions, API
authorization, queue/worker behavior, provider timeouts/429/malformed
data, webhook signatures and dedupe.

**End-to-end:** signup → organization → ICP → provider search → enrich →
campaign approval → sandbox send → simulated reply → stop sequence →
CRM/analytics.

**Critical negative cases:** - Cross-tenant read/update/export. -
Duplicate webhook delivery. - Send job retried. - Unsubscribe just
before scheduled send. - Mailbox token revoked. - Provider
timeout/429/500. - Credit reservation succeeds but provider fails. -
Provider succeeds but app times out before recording result. - AI
returns invalid JSON or unsupported claims.

## Suggested tools

Choose one per category and standardize: - Test runner: Vitest or
Jest. - API tests: Supertest. - Browser E2E: Playwright. - Validation:
Zod or Joi. - Structured logs: Pino or Winston. - Error monitoring:
Sentry. - AI traces: Langfuse if useful. - Metrics: Prometheus/Grafana
when needed.

## Observability

Record request/job ID, organization ID (internal safe ID), module,
operation, provider, duration, outcome, error code and retry count.
Monitor API latency/errors, queue lag/failures, provider latency/429s,
send/bounce/complaint outcomes, mailbox sync lag, AI tokens/cost,
enrichment yield/cost and usage reconciliation. Do not log full message
bodies or secrets.

## Deployment

Local Docker Compose: PostgreSQL, Redis, API, worker and frontend.
Production: Nginx/HTTPS, separate API and worker processes, backed-up
PostgreSQL, Redis configured for BullMQ needs, secret configuration,
controlled migrations, health checks, centralized logs and alerts. A
single VPS is not high availability.

## Recovery

Automate PostgreSQL backups; define RPO/RTO; test restore regularly.
Define how queued work is reconstructed after Redis loss. Keep
encryption-key recovery separate and secure. Provide emergency pause for
agents/campaigns.

## Production checklist

-   [ ] Tenant isolation and role tests pass.
-   [ ] Secrets absent from frontend and logs.
-   [ ] OAuth credentials encrypted/revocable.
-   [ ] Provider limits/timeouts handled.
-   [ ] Sends, webhooks and billing idempotent.
-   [ ] Suppression checked immediately before send.
-   [ ] Queue failure/replay documented.
-   [ ] Backup restore tested.
-   [ ] Alerts and incident ownership defined.
-   [ ] AI outputs validated and factual claims grounded.
-   [ ] Load/security tests completed for initial scale.
-   [ ] Market/vendor compliance reviewed.
-   [ ] Release and rollback tested.
