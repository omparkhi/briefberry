# 04 --- Database Design

## Database decision

Use PostgreSQL + Prisma as the single primary database. The product has
relational tenancy, leads, campaigns, conversations, deals and billing
ledgers. Use JSONB for genuinely provider-specific
metadata/configuration, not as a replacement for relational columns. Do
not add MongoDB to MVP.

## Conventions

-   UUID primary keys; UTC timestamps.
-   Tenant-owned rows include `organization_id`.
-   Money stored as integer minor units plus currency code.
-   Usage ledger is append-only.
-   Provider metadata is minimized and retained only as permitted.
-   Normalize emails/domains for deduplication; uniqueness is
    tenant-scoped where appropriate.

## Core tables

### Identity and tenancy

-   `users(id, email_normalized, password_hash, name, status, created_at)`
-   `organizations(id, name, slug, status, plan_id)`
-   `memberships(id, organization_id, user_id, role, status)` unique
    organization/user
-   `invitations(id, organization_id, email, role, token_hash, expires_at)`
-   `organization_settings(organization_id, timezone, locale, preferences_json)`

### Business and ICP

-   `business_profiles(id, organization_id, website, description, products_json, approved_at)`
-   `icp_profiles(id, organization_id, name, criteria_json, exclusions_json, version, status)`

### Prospect data

-   `companies(id, organization_id, name, normalized_domain, industry, employee_range, location_json)`
-   `contacts(id, organization_id, company_id, first_name, last_name, title, profile_url)`
-   `contact_points(id, organization_id, contact_id, type, value, normalized_value, verification_status, verified_at)`
-   `leads(id, organization_id, contact_id, company_id, status, score, score_version, owner_user_id)`
-   `lead_sources(id, organization_id, lead_id, provider, provider_record_id, source_type, observed_at, metadata_json)`
-   `enrichment_records(id, organization_id, lead_id, provider, field_name, status, confidence, cost_units, completed_at)`
-   `signals(id, organization_id, company_id, contact_id, signal_type, evidence_url, observed_at, confidence, expires_at)`
-   `saved_searches(id, organization_id, name, criteria_json, created_by)`

### Agents

-   `agents(id, organization_id, name, type, status, config_json, approval_policy)`
-   `agent_runs(id, organization_id, agent_id, status, started_at, finished_at, summary_json, error_code)`
-   `agent_run_steps(id, run_id, step_key, status, input_ref, output_ref, error_json)`
-   `agent_schedules(id, organization_id, agent_id, cron, timezone, enabled)`

### Outreach and inbox

-   `mailboxes(id, organization_id, provider, email, status, encrypted_tokens_ref, scopes_json)`
-   `campaigns(id, organization_id, name, status, settings_json, created_by)`
-   `sequences(id, organization_id, campaign_id, name, status)`
-   `sequence_steps(id, sequence_id, position, channel, delay_seconds, config_json)`
-   `sequence_enrollments(id, organization_id, sequence_id, lead_id, status, current_step, next_run_at, idempotency_key)`
-   `conversations(id, organization_id, lead_id, channel, mailbox_id, status, assigned_user_id)`
-   `messages(id, organization_id, enrollment_id, conversation_id, direction, channel, provider_message_id, status, body_ref, sent_at)`
-   `message_events(id, organization_id, message_id, event_type, provider_event_id, occurred_at, payload_json)`
-   `suppressions(id, organization_id, contact_point_hash, reason, source, created_at)`

### CRM, billing and operations

-   `deals(id, organization_id, company_id, primary_contact_id, name, stage, amount_minor, currency, expected_close_at)`
-   `activities(id, organization_id, lead_id, deal_id, user_id, type, due_at, completed_at, metadata_json)`
-   `subscriptions(id, organization_id, provider, provider_subscription_id, status, plan_id, period_start, period_end)`
-   `usage_ledger(id, organization_id, operation, quantity, unit, amount_minor, currency, status, idempotency_key, reference_type, reference_id)`
-   `provider_accounts(id, organization_id, provider, external_account_id, status, credentials_ref, config_json)`
-   `webhook_events(id, provider, external_event_id, received_at, processed_at, status, payload_ref)`
-   `audit_logs(id, organization_id, actor_user_id, action, resource_type, resource_id, created_at, metadata_json)`

## Relationships

``` text
User --< Membership >-- Organization
Organization --< ICPProfile
Organization --< Company --< Contact --< ContactPoint
Organization --< Lead >-- Contact
Lead --< LeadSource / EnrichmentRecord
Company or Contact --< Signal
Organization --< Agent --< AgentRun --< AgentRunStep
Organization --< Campaign --< Sequence --< SequenceStep
Sequence --< Enrollment >-- Lead
Lead --< Conversation --< Message --< MessageEvent
Organization --< Deal / Activity / UsageLedger / AuditLog
```

## Indexes and constraints to plan

-   Unique normalized user email; unique organization slug.
-   Unique `(organization_id, user_id)` membership.
-   Tenant-scoped unique company domain where non-null.
-   Tenant-scoped contact-point dedupe index.
-   Leads by `(organization_id, status, created_at)` and score.
-   Enrollments by `(status, next_run_at)`.
-   Messages by `(organization_id, conversation_id, sent_at)`.
-   Unique provider event ID and usage idempotency key.
-   Audit logs by `(organization_id, created_at)`.

Validate indexes with query plans; do not index every field.

## Tenant isolation

Derive organization scope from authenticated membership, not an
untrusted client parameter. Every tenant-owned repository method
requires organization ID. Test cross-tenant read/update/delete/export.
Consider PostgreSQL RLS as an additional layer only after
connection/session behavior is designed and tested. Worker jobs must
re-check organization/resource ownership.

## Lifecycle

Define retention/deletion for provider personal data, messages, OAuth
tokens, AI traces, webhook payloads and backups. Do not retain raw
provider responses forever. Encrypt credentials and sensitive message
content with a documented key-management and rotation plan.
