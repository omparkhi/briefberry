# 05 --- API and Asynchronous Workflows

## API conventions

-   Base path `/api/v1`; HTTPS in production; JSON.
-   Authenticated requests use the selected session/token strategy.
-   Organization scope is derived from authenticated membership.
-   Validate path/query/body with one standard schema library (choose
    Zod or Joi).
-   Paginate large lists; use consistent error envelopes and request
    IDs.
-   Never expose provider credentials or raw OAuth tokens.

Success:

``` json
{"data":{"id":"uuid","status":"queued"},"meta":{"requestId":"req_123"}}
```

Error:

``` json
{"error":{"code":"VALIDATION_ERROR","message":"Request is invalid","details":[]},"meta":{"requestId":"req_123"}}
```

## Endpoint inventory

**Auth/workspace** - `POST /auth/register`, `/auth/login`,
`/auth/refresh`, `/auth/logout` - `GET /me`, `GET /organizations`,
`POST /organizations` - `GET /organizations/:id/members`,
`POST /organizations/:id/invitations`

**Business profile/ICP** - `GET/PUT /business-profile` -
`POST /business-profile/analyze-website` (returns job ID) -
`GET/POST /icps`, `PATCH /icps/:id`, `POST /icps/:id/activate`

**Discovery/leads** - `POST /lead-searches` (queued) -
`GET /lead-searches/:id` - `GET /leads`, `GET/PATCH /leads/:id` -
`POST /leads/import`, `GET /leads/export` - `POST /leads/:id/enrich`,
`POST /leads/bulk-enrich` - `GET /signals`

**Agents** - `GET/POST /agents`, `PATCH /agents/:id` -
`POST /agents/:id/run`, `/pause`, `/resume` - `GET /agents/:id/runs`,
`GET /agent-runs/:id`

**Mail/campaign/inbox** - `GET /mailboxes`,
`POST /mailboxes/oauth/start`, `GET /mailboxes/oauth/callback`,
`DELETE /mailboxes/:id` - `GET/POST /campaigns`,
`PATCH /campaigns/:id` - `POST /campaigns/:id/approve`, `/pause`,
`/resume` - `GET /conversations`, `GET /conversations/:id/messages` -
`POST /conversations/:id/reply-drafts`, `POST /messages/:id/send-reply`

**CRM/billing** - `GET/POST /deals`, `PATCH /deals/:id` -
`GET/POST /activities` - `GET /analytics/overview`,
`/analytics/campaigns` - `GET /billing/usage`, `/billing/subscription` -
`POST /billing/checkout`

This is an endpoint inventory, not a final OpenAPI contract. Each route
still needs exact schema, permissions, status codes and tests.

## Search request example

``` json
{
  "name": "Maharashtra manufacturing founders",
  "criteria": {
    "industries": ["manufacturing"],
    "titles": ["founder", "owner", "managing director"],
    "locations": ["Maharashtra, India"],
    "employeeRanges": ["51-200", "201-500"]
  },
  "limit": 50
}
```

Return a queued search ID; fetch results asynchronously. Do not hold
HTTP requests open for provider research.

## BullMQ queues

  Queue                  Work
  ---------------------- ----------------------------------------
  `website-analysis`     Analyze customer website
  `lead-discovery`       Provider search and normalization
  `lead-enrichment`      Enrich contact/company
  `signal-monitoring`    Refresh supported signals
  `ai-processing`        Generation, extraction, classification
  `campaign-execution`   Run due sequence step
  `mailbox-sync`         Sync mailbox
  `reply-processing`     Classify reply and stop sequence
  `analytics`            Aggregate metrics

Job payloads include organization ID, resource IDs, actor if relevant,
schema version and stable idempotency key. Keep payloads minimal; never
include API keys or OAuth tokens.

## Retry policy

Retry transient timeouts, 429 and eligible 5xx with exponential backoff
and jitter; honor `Retry-After`. Do not retry permanent
validation/auth/permission failures. Bound attempts, record sanitized
final error, and expose failed-job review/manual replay. Enforce
provider rate limits centrally.

## Idempotency

Mandatory for sends, webhooks, credits, sequence-step execution, lead
creation from repeated provider results and payment events. A send key
can be `orgId:enrollmentId:stepId:generation`. Persist a durable
operation record before external side effect. If provider accepted a
send but response timed out, reconcile before retry; blind retry can
duplicate an email.

## Events

Use versioned events such as `lead.discovered.v1`,
`lead.enrichment.completed.v1`, `agent.run.completed.v1`,
`campaign.approved.v1`, `message.sent.v1`, `message.replied.v1`,
`contact.unsubscribed.v1`, `usage.settled.v1`. Include
organization/resource IDs, timestamp and schema version; avoid sensitive
message content.

## Enrollment state machine

Active flow: `draft → active → waiting → completed`. Interrupt/terminal
states: `replied`, `unsubscribed`, `bounced`, `paused`, `failed`,
`cancelled`.

Before every send re-check campaign/enrollment state, suppression, reply
status, mailbox connection, sending limits, timezone window, approval
and idempotency.

## Webhooks

Verify signature, persist unique provider event ID, acknowledge quickly,
process asynchronously, deduplicate repeats, handle out-of-order events
and map provider account to a known organization. Never trust
organization IDs from webhook payload alone.
