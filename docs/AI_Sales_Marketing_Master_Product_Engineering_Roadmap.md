# AI Sales & Marketing Platform

# Master Product & Engineering Development Roadmap

**Document type:** Product Strategy + Product Requirements + Technical
Delivery Plan\
**Version:** 1.0\
**Date:** 21 December 2026\
**Status:** Engineering baseline for planning and implementation\
**Product benchmark:** Gojiberry-equivalent B2B prospecting and outbound
workflow, followed by staged expansion

------------------------------------------------------------------------

## 0. How to use this document

This is the single master roadmap for product, engineering and delivery.
It is intended to be read by the founder, product owner, engineering
lead, designers and developers before and during implementation.

It answers five questions:

1.  **What are we building?** Product scope, users, workflows and
    release outcomes.
2.  **What exactly must each module do?** Features, screens, backend
    responsibilities, data and edge cases.
3.  **How should it be built?** Architecture, stack, integrations,
    queues, AI and security.
4.  **In what order should we build it?** Dependencies, milestones,
    deliverables and acceptance criteria.
5.  **How do we know it works?** Quality gates, product metrics, pilot
    criteria and production readiness.

### Document conventions

-   **Build** means product logic and user experience owned by our
    application.
-   **Integrate** means use an external specialist provider behind an
    adapter.
-   **Candidate provider** means a vendor worth evaluating, not a
    confirmed selection or guaranteed capability.
-   **MVP** means the first commercially usable B2B product, not a
    throwaway demo.
-   **TBD** means a decision must be resolved before the affected
    implementation depends on it.
-   Every external integration must be verified against current official
    documentation, account access, pricing, rate limits, data rights,
    geographic coverage and terms.

This document is the execution baseline. It does not replace detailed
API reference docs or vendor contracts, but it is specific enough to
guide engineering tickets and implementation.

------------------------------------------------------------------------

# PART I --- PRODUCT DEFINITION

## 1. Product vision

Build a unified SaaS platform that helps B2B businesses find relevant
prospects, understand buying context, enrich and qualify leads, run
personalized outbound sales workflows, manage conversations and measure
sales outcomes.

The initial product should reach functional parity with the core
Gojiberry-style workflow:

**Business understanding → ICP → signals → discovery → enrichment →
scoring → AI agents → email and permitted LinkedIn workflows → sequences
→ unified inbox → reply management → CRM → analytics.**

After this workflow is reliable and commercially validated, extend the
same platform into WhatsApp sales, AI voice, organic and paid marketing,
B2C acquisition, workforce management and founder reporting.

### Product principle

We should not become a thin UI wrapper around Apollo, Clay, an LLM and
an email sender.

We should **own**: - Customer experience and dashboard. - Workspace and
permissions. - ICP and prospecting workflow. - Provider-independent
discovery/enrichment orchestration. - Agent configuration and execution
control. - Campaign and sequence state machine. - Unified inbox
experience. - CRM data model and activity history. - Usage/credit
ledger. - Analytics and attribution. - Auditability, security and
operational controls.

We should **integrate** specialist infrastructure for: - B2B
company/contact databases. - Contact and company enrichment. - Email
verification. - Buying-signal data. - Search and web research. - LLMs. -
Mailbox connectivity and email delivery. - LinkedIn capabilities only
where permitted. - Later: WhatsApp Business Platform, telephony/speech,
social publishing and advertising APIs.

## 2. Target customers and launch focus

### Initial customer segments

1.  B2B founders and owner-led businesses.
2.  Small and medium-sized B2B sales teams.
3.  Agencies running prospecting for clients.
4.  Sales managers who need pipeline and team visibility.

### Geography

India and international markets, subject to: - Data-provider coverage. -
API and platform availability. - Data licensing and privacy
obligations. - Electronic marketing, telemarketing and consent rules. -
Mailbox and sender-provider policies.

### Initial use cases

-   Find companies matching an ICP.
-   Find relevant decision-makers inside those companies.
-   Identify available buying context/signals.
-   Enrich and verify contact details.
-   Prioritize prospects.
-   Generate evidence-grounded outreach.
-   Run controlled email sequences and supported LinkedIn workflows.
-   Manage replies and follow-up.
-   Track leads, opportunities and outcomes.

### Deliberate MVP focus

Start with **B2B prospecting and outbound sales**. Do not try to serve
B2C ecommerce, social media management, ad buying, voice calling and
workforce management in the first release. Those are later product
stages.

## 3. Product outcomes and value proposition

The product must help a customer: - Spend less time manually finding and
researching prospects. - Improve the proportion of discovered prospects
that are relevant and contactable. - Reduce manual personalization and
follow-up work. - Avoid losing replies and sales opportunities across
channels. - See the true cost and outcome of prospecting activity. -
Keep humans in control of consequential sales actions.

Do not position success as "AI sent 10,000 messages." Better measures
are qualified prospects, positive replies, meetings, qualified
opportunities and cost per outcome.

## 4. User roles

  -----------------------------------------------------------------------
  Role                                Main permissions
  ----------------------------------- -----------------------------------
  Owner                               Organization settings, billing,
                                      members, integrations, all
                                      workspace data

  Admin                               Members, integrations and workspace
                                      configuration; billing only if
                                      granted

  Manager                             Leads, campaigns, agents,
                                      assignments and team reporting

  Member                              Assigned/shared leads,
                                      conversations, tasks and campaigns
                                      within granted permissions
  -----------------------------------------------------------------------

All permissions must be enforced by the backend. Hiding controls in the
frontend is not access control.

## 5. Product scope by release

  -----------------------------------------------------------------------
  Release                 Scope                   Customer outcome
  ----------------------- ----------------------- -----------------------
  MVP 1A                  Onboarding, ICP, AI     Find, qualify and
                          search, discovery,      prepare relevant
                          signals, enrichment,    prospects
                          scoring, agents/review  

  MVP 1B                  AI personalization,     Contact prospects and
                          email, permitted        manage conversations
                          LinkedIn workflows,     
                          sequences, inbox and    
                          replies                 

  MVP 1C                  CRM, analytics,         Operate and pay for the
                          workspace/team,         complete workflow
                          billing, integrations,  
                          security and            
                          reliability             

  Stage 2                 WhatsApp sales          Add WhatsApp as a
                                                  managed sales channel

  Stage 3                 AI voice sales          Qualify, book and
                                                  follow up over calls

  Stage 4                 Organic social/content  Plan, create, approve
                                                  and publish content

  Stage 5                 Marketing/ad campaigns  Manage campaigns,
                                                  budgets and ROI
                                                  visibility

  Stage 6                 B2C acquisition         Use first-party
                                                  consumer/ecommerce data

  Stage 7                 Human sales workforce   Manage sales teams,
                                                  tasks and performance

  Stage 8                 Founder WhatsApp        Query authorized
                          assistant               company sales data
                                                  through WhatsApp

  Stage 9                 Advanced sales          Predict, optimize and
                          intelligence            recommend using real
                                                  outcome data
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# PART II --- PRODUCT EXPERIENCE AND CORE WORKFLOW

## 6. End-to-end customer journey

### Step 1 --- Create workspace

The user registers, creates an organization and enters basic company
details. The system creates the tenant boundary, default owner
membership and initial settings.

### Step 2 --- Understand the business

The user provides a website and business description. The system fetches
permitted public pages, extracts relevant information and proposes a
structured business profile. The user reviews and approves it.

### Step 3 --- Define the ICP

The system proposes an Ideal Customer Profile: - Industries and
sub-industries. - Company size and employee range. - Geography. - Job
titles and seniority. - Company characteristics. - Keywords and
technologies where data is available. - Exclusions and disqualifiers.

The ICP is editable and versioned. Agents and searches must reference
the ICP version used.

### Step 4 --- Discover prospects

The user enters a natural-language search or uses filters. The system
converts it into structured criteria, validates the criteria and calls
one or more configured discovery providers.

The system normalizes provider responses, deduplicates them against the
organization's existing records, records source/provenance and displays
results.

### Step 5 --- Enrich and qualify

The user selects leads or applies an approved automation rule. The
enrichment engine checks existing data, reserves usage if chargeable,
calls the selected provider waterfall, records field-level provenance
and verification state, and settles actual usage.

The scoring engine calculates a transparent fit score and reason codes.

### Step 6 --- Create an agent or campaign

The customer creates a prospecting agent or campaign, assigns an ICP,
selects allowed actions, sets budgets and defines approval requirements.

The agent may discover, research, qualify and prepare leads. It must not
bypass organization permissions, suppression rules, credit limits or
sending approval.

### Step 7 --- Prepare outreach

AI generates email and permitted channel drafts using verified
company/prospect context and sourced signals. Unsupported facts are
omitted. The user previews, edits and approves.

### Step 8 --- Execute sequences

The sequence engine schedules channel steps and follow-ups. Before every
send, it checks eligibility, suppression, replies, mailbox health,
sending limits, timezone windows, approval and idempotency.

### Step 9 --- Manage replies

Mailbox sync receives replies and updates conversations. AI classifies
the reply and can draft a suggested response. The system stops or pauses
future sequence steps when the prospect replies, opts out, bounces or
becomes ineligible.

### Step 10 --- Manage pipeline and measure outcomes

The customer updates lead status, tasks, deals and meeting outcomes.
Analytics connects discovery, enrichment, campaign and sales events
without overstating attribution.

------------------------------------------------------------------------

# PART III --- MVP MODULE-BY-MODULE DEVELOPMENT SPECIFICATION

## 7. Module 0 --- Engineering foundation

This is a prerequisite, not a customer-facing feature.

### Build

-   Repository structure for frontend and backend.
-   Local development environment.
-   Environment configuration and secret handling.
-   Database connection and migrations.
-   Queue connection and worker process.
-   Structured logging and request IDs.
-   Central error handling.
-   CI checks and test commands.
-   Docker Compose for local dependencies.

### Technical implementation

-   Frontend: React + Vite + JavaScript.
-   Backend: Node.js + Express.js + JavaScript ES modules.
-   Database: PostgreSQL + Prisma.
-   Queue: Redis + BullMQ.
-   Tests: choose Vitest or Jest; Supertest for API tests; Playwright
    for browser E2E.
-   Validation: choose Zod or Joi and standardize.
-   Logging: choose Pino or Winston and standardize.

### Deliverables

-   Running frontend.
-   Running Express API.
-   Running worker process.
-   PostgreSQL schema/migration baseline.
-   Redis/BullMQ health check.
-   `.env.example` without secrets.
-   README with setup, migration, test and run commands.

### Acceptance criteria

A new developer can clone the repository, configure local environment,
start dependencies, run migrations, start frontend/API/worker and
execute tests using documented commands.

------------------------------------------------------------------------

## 8. Module 1 --- Authentication, users and organizations

### Objective

Provide secure user identity and organization-level multi-tenancy from
day one.

### User-facing features

-   Sign up, login and logout.
-   Password reset and email verification where required.
-   Create organization/workspace.
-   Invite members.
-   Accept/revoke invitation.
-   Assign roles.
-   Switch between organizations if user belongs to multiple workspaces.
-   View profile and session/account settings.

### Frontend screens

-   Sign up/login.
-   Forgot/reset password.
-   Organization setup.
-   Invite members.
-   Members and roles settings.
-   Organization switcher.
-   Profile/security settings.

### Backend responsibilities

-   Identity and password verification.
-   Session/access token lifecycle.
-   Membership and invitation logic.
-   Role/permission checks.
-   Organization-scoped request context.
-   Audit events for sensitive actions.

### Data entities

`users`, `organizations`, `memberships`, `invitations`,
`organization_settings`, `audit_logs`.

### Security rules

-   Hash passwords with Argon2id or bcrypt.
-   Use a deliberate access/refresh strategy; rotate and revoke refresh
    tokens.
-   Consider HttpOnly/Secure/SameSite cookies for browser sessions and
    document CSRF protection if cookie-based.
-   Derive organization access from authenticated membership, not an
    untrusted request field.
-   Enforce authorization in every backend route/service.
-   Test cross-tenant access for reads, writes, exports and background
    jobs.

### Acceptance criteria

-   User can register and create an organization.
-   Owner can invite and manage members.
-   Unauthorized users cannot access the workspace.
-   User from organization A cannot read or mutate organization B data.
-   Revoked members lose access immediately or within the documented
    session invalidation window.
-   Sensitive actions are audited.

------------------------------------------------------------------------

## 9. Module 2 --- Business onboarding and AI configuration

### Objective

Understand the customer's company and create reusable business context
for prospecting and personalization.

### User-facing features

-   Website URL input.
-   Company description, product/service and value proposition editor.
-   Target customer and geography inputs.
-   Company knowledge/context editor.
-   Preferred language and messaging tone.
-   Website analysis status and source pages.
-   Approve/reject extracted information.

### Workflow

1.  User submits website.
2.  API validates URL and enqueues website-analysis job.
3.  Worker fetches permitted public pages safely.
4.  Extractor converts pages to clean text.
5.  LLM proposes structured business profile.
6.  Schema validator checks output.
7.  System stores draft and evidence/source URLs.
8.  User reviews and approves.

### Build

-   Business profile data model.
-   Website analysis workflow.
-   Source/evidence tracking.
-   Editable profile and version history.
-   Approval state.

### Integrate

-   LLM API for extraction and structured summarization.
-   Search/crawling service or controlled crawler where appropriate.
-   HTML parser/readability extraction library.

### Important technical safeguards

-   Treat website content as untrusted input; prompt injection from
    pages must not change system instructions or trigger tools.
-   Prevent SSRF: block localhost, private/link-local and cloud metadata
    IPs; validate redirects and DNS resolution.
-   Respect access restrictions and site terms.
-   Do not crawl authenticated/private areas.
-   LLM output must be schema-validated.
-   AI proposes; customer approves. Do not silently replace approved
    company context.

### Data entities

`business_profiles`, `business_profile_sources`, optional version table
or versioned JSON snapshots.

### Acceptance criteria

-   Customer can save and edit a business profile.
-   Website analysis is asynchronous and reports progress/failure.
-   Every extracted claim can be traced to a source or marked as
    inferred/unknown.
-   Malformed or unsafe website input is rejected.
-   User approval is required before the profile becomes the default AI
    context.

------------------------------------------------------------------------

## 10. Module 3 --- ICP builder and ICP management

### Objective

Translate business goals into structured prospect qualification
criteria.

### ICP fields

-   Industry/sub-industry.
-   Geography.
-   Company size/employee range.
-   Revenue range if supported by data.
-   Job title/seniority/function.
-   Company keywords.
-   Technologies or business attributes where available.
-   Exclusion industries, companies, titles and geographies.
-   Custom qualification rules.

### User-facing features

-   AI-suggested ICP.
-   Manual editing.
-   Multiple ICP profiles.
-   ICP version history.
-   Activate/deactivate.
-   Preview matching criteria.
-   Assign ICP to search, agent or campaign.

### Build

-   ICP schema and validation.
-   AI generation from approved business profile.
-   Versioning and change history.
-   Criteria-to-provider filter mapping.
-   Exclusion rules.

### Technical rules

-   Keep canonical internal criteria independent of vendor filters.
-   Provider adapters translate canonical criteria to provider-specific
    filters.
-   Unsupported filters must be disclosed; never silently pretend they
    were applied.
-   Save the exact ICP version used for each search and agent run.

### Data entities

`icp_profiles`, `icp_versions` or immutable version snapshots,
`agent_icp_assignments`.

### Acceptance criteria

-   User can create, edit, version and activate multiple ICPs.
-   Search/agent execution records the ICP version.
-   Unsupported provider filters are surfaced to the user.
-   Exclusions are applied after provider results as a second validation
    layer.

------------------------------------------------------------------------

## 11. Module 4 --- AI lead discovery

### Objective

Find companies and decision-makers matching a customer's ICP.

### User-facing features

-   Natural-language search.
-   Advanced structured filters.
-   Search history.
-   Saved searches.
-   Company and people results.
-   Result source and freshness.
-   Add selected results to lists/leads.
-   CSV import/export.
-   Lookalike discovery from customer-provided examples, when provider
    capability supports it.

### Search workflow

1.  User submits query or filters.
2.  Query parser converts natural language into canonical criteria.
3.  User can review/edit filters before search.
4.  Discovery service selects configured provider(s).
5.  Provider adapter calls the provider API.
6.  Response is normalized to internal company/contact shape.
7.  Deduplication checks organization records.
8.  Results and source references are saved.
9.  Search job status and usage are updated.
10. UI displays results with available fields and provenance.

### Candidate providers

-   **Apollo:** evaluate first for B2B people/company discovery.
-   **People Data Labs:** evaluate as an alternative or supplementary
    data provider.
-   Other licensed providers may be added after coverage and economics
    are measured.
-   Customer CSV import is a required fallback input channel.

### What we build ourselves

-   Search UX and filters.
-   Natural-language-to-filter conversion.
-   Canonical search criteria.
-   Provider adapter interface.
-   Provider routing/fallback policy.
-   Normalization and deduplication.
-   Saved searches and lists.
-   Usage/credit accounting.
-   Search history and logs.

### Provider adapter contract

Internal operations may include: - `searchPeople(criteria, context)` -
`searchCompanies(criteria, context)` - `getCapabilities()` -
`healthCheck()`

Do not hardcode Apollo response fields in the lead module. Map provider
response into our canonical model.

### Critical distinction: search versus reveal/enrichment

Do not assume a search endpoint returns a usable business email or phone
number. Some vendors separate search, reveal and enrichment;
capabilities and charges depend on plan and API access. Verify exact
endpoints and entitlements before implementation.

### Data to preserve

-   Provider name.
-   Provider record ID.
-   Search ID and search criteria version.
-   Source timestamp.
-   Available company/person fields.
-   Provider result reference.
-   Data quality/verification state.

### Acceptance criteria

-   Search can run asynchronously.
-   Results are normalized and deduplicated.
-   Search source and timestamp are visible.
-   Unsupported filters are disclosed.
-   Provider timeout/rate limit is handled.
-   User can save selected results to workspace.
-   Usage is recorded without duplicate charges.

------------------------------------------------------------------------

## 12. Module 5 --- Buying signals and intent intelligence

### Objective

Identify relevant company/prospect events that may indicate timing or
sales opportunity.

### Initial signal categories

-   Funding announcements.
-   Hiring/job postings.
-   Leadership/job changes.
-   Company expansion or new locations.
-   Public company announcements.
-   Relevant technology adoption where data is available.
-   Competitor/topic engagement where a licensed source supports it.
-   Website changes or visitor activity only where technical capability
    and consent/legal basis support it.

### User-facing features

-   Signal feed.
-   Signal type and description.
-   Company/contact match.
-   Evidence/source URL.
-   Published/observed timestamp.
-   Freshness indicator.
-   Confidence/quality.
-   Filter and subscribe to signal types.
-   Route signal matches into lists, review queue or agents.

### Build

-   Canonical signal schema.
-   Signal deduplication.
-   Source and timestamp tracking.
-   Freshness/expiry rules.
-   ICP matching.
-   Signal-to-lead routing.
-   Signal audit trail.

### Integrate

Licensed signal APIs, public feeds or controlled research sources. Do
not build an expensive crawler network before validating which signals
customers actually use.

### Signal record fields

`organization_id`, `company_id/contact_id`, `signal_type`, `summary`,
`evidence_url`, `published_at`, `observed_at`, `provider`, `confidence`,
`expires_at`, `status`.

### Acceptance criteria

-   Each signal has source and timestamp.
-   Duplicate signals are consolidated.
-   Stale signals are identified or expired.
-   User can filter and route signal matches.
-   No unsupported claim of universal visitor identification or complete
    intent coverage.

------------------------------------------------------------------------

## 13. Module 6 --- Lead enrichment and waterfall engine

### Objective

Turn discovered company/contact records into usable, traceable prospect
records.

### Enrichment fields

-   Business email.
-   Email verification status.
-   Available phone number.
-   Job title and seniority.
-   Company domain, industry, size and location.
-   Professional profile URL.
-   Company description and relevant firmographics.

### User-facing features

-   Enrich one lead.
-   Bulk enrich selected leads.
-   Auto-enrich based on rules.
-   Show missing/available fields.
-   Show provider source and last checked time.
-   Show verification state and confidence.
-   Show credit/usage estimate before bulk operations where possible.
-   Re-enrich when data is stale or missing.

### Waterfall workflow

1.  Check existing field values and freshness.
2.  Determine which fields are missing or stale.
3.  Check organization plan/credit balance and operation limits.
4.  Reserve expected usage with idempotency key.
5.  Select first eligible provider.
6.  Call provider with timeout, rate limit and retry policy.
7.  Normalize and validate returned fields.
8.  If required fields remain missing, call next provider according to
    waterfall rules.
9.  Record field-level provenance and verification.
10. Persist final record.
11. Settle actual usage; release unused reservation.
12. Publish completion status.

### Candidate providers

-   Apollo enrichment/reveal if supported by selected account.
-   People Data Labs or another licensed data source.
-   ZeroBounce or equivalent email verification provider.

### Build

-   Waterfall orchestrator.
-   Provider adapters.
-   Field-level provenance.
-   Confidence and verification states.
-   Usage reservation/settlement.
-   Duplicate-charge prevention.
-   Re-enrichment policies.

### Rules

-   A returned email is not automatically verified.
-   Do not overwrite a verified field with a lower-confidence value.
-   Preserve source and timestamp per field.
-   Do not retry chargeable operations blindly.
-   Respect provider licensing and retention terms.

### Acceptance criteria

-   Single and bulk enrichment work asynchronously.
-   Each field shows source/status/time.
-   Verification is distinct from discovery.
-   Waterfall stops when policy conditions are met.
-   Failed provider calls do not corrupt existing records.
-   Retries do not double-charge.
-   Cost per successful enriched field/lead is measurable.

------------------------------------------------------------------------

## 14. Module 7 --- Lead scoring and qualification

### Objective

Prioritize prospects using transparent rules that customers can
understand.

### Initial scoring dimensions

-   ICP fit: industry, geography, size, company attributes.
-   Decision-maker fit: title, function, seniority.
-   Data quality: completeness, verification and freshness.
-   Signal fit: supported signal type and recency.
-   Engagement: reply or other valid engagement events.

### Build

-   Configurable scoring rules.
-   Default scoring model.
-   Score versioning.
-   Reason codes.
-   Recalculation jobs.
-   Manual override with audit history.
-   Score filters and sorting.

### Important rules

-   Begin with deterministic weighted rules.
-   Do not call it predictive AI until trained and validated on real
    outcome data.
-   Do not treat email opens as reliable buying intent.
-   Show why the score was assigned.
-   Keep score model version on each result.

### Acceptance criteria

-   Every score has reason codes.
-   Score can be recalculated after ICP/rule changes.
-   User can understand which criteria raised or lowered a score.
-   Manual overrides are audited.

------------------------------------------------------------------------

## 15. Module 8 --- AI sales prospecting agents

### Objective

Allow customers to configure agents that execute controlled prospecting
workflows.

### Agent types for MVP

-   Discovery agent: finds prospects matching an ICP.
-   Signal-monitoring agent: checks configured signal sources.
-   Qualification agent: enriches/reviews/scorers prospects.
-   Prospecting workflow agent: coordinates discovery → enrichment →
    qualification → review queue.

Avoid creating many narrowly named agents before there are distinct
workflows. Agent types can share common orchestration and tool
permissions.

### User-facing features

-   Create/edit agent.
-   Assign ICP and signal rules.
-   Select allowed tools/actions.
-   Set schedule or manual trigger.
-   Set daily/run budget and usage limits.
-   Select approval mode.
-   Start/pause/resume.
-   View run history, logs, results and failures.
-   Review proposed leads/actions.

### Agent lifecycle

`draft → active → running → waiting → completed`

Other states: `paused`, `failed`, `cancelled`, `needs_approval`.

### Build

-   Agent configuration model.
-   Agent run/step persistence.
-   Scheduler using BullMQ repeatable/delayed jobs or a controlled
    scheduler design.
-   Tool registry with explicit permissions.
-   Budget and action limits.
-   Approval queue.
-   Pause/cancel handling.
-   Audit trail and run logs.

### AI implementation

-   Direct model API for simple extraction, scoring recommendations and
    generation.
-   LangGraph.js only if a workflow needs stateful multi-step branching
    or human-in-the-loop checkpoints.
-   BullMQ handles background execution; it is not the agent reasoning
    framework.

### Autonomy policy

Default: - Discovery/research may run automatically within limits. -
Enrichment may run within customer credit limits. - Drafting may run
automatically. - Campaign launch and sending require explicit approval
by default. - Any later autonomous send mode must enforce suppression,
rate limits, sending windows, audit and emergency pause in deterministic
code.

### Acceptance criteria

-   Agent can be configured, started, paused and resumed.
-   Every run has status, steps, actions, errors and usage.
-   Agent respects assigned ICP and permissions.
-   Budget limits stop or pause execution.
-   Failed runs can be inspected and safely retried.
-   Human approval gates are enforced by backend.

------------------------------------------------------------------------

## 16. Module 9 --- AI copywriting and personalization

### Objective

Generate relevant, evidence-grounded outreach drafts.

### User-facing features

-   Email subject/body.
-   LinkedIn message drafts for permitted workflows.
-   Icebreakers and follow-ups.
-   Templates.
-   Tone/language preferences.
-   Preview, edit, regenerate and approve.
-   Personalization variables.
-   Evidence/source references for factual claims.

### Inputs

-   Approved business profile.
-   ICP and offer/value proposition.
-   Prospect role and company facts.
-   Verified fields and sourced signals.
-   Campaign objective and CTA.
-   Prior conversation context where relevant.

### Build

-   Prompt/template versioning.
-   Context builder.
-   Personalization service.
-   Output validation.
-   Evidence references.
-   Human approval workflow.
-   Generation usage/cost tracking.

### AI rules

-   Never invent funding, hiring, company events or personal facts.
-   If evidence is missing, omit the claim or phrase uncertainty.
-   Do not send generated text automatically unless campaign policy
    permits it.
-   Keep prompts task-specific; avoid injecting the entire company/lead
    database into every call.
-   Validate structured outputs and apply content/suppression policies
    outside the LLM.

### Acceptance criteria

-   Draft uses correct prospect/company context.
-   Factual claims can be traced to evidence.
-   User can edit and approve.
-   AI output failure does not block manual composition.
-   Token usage, model, prompt version and latency are recorded.

------------------------------------------------------------------------

## 17. Module 10 --- Multichannel outreach and sequence engine

### Objective

Run reliable, controlled prospecting campaigns across email and
supported LinkedIn workflows.

### Campaign features

-   Campaign create/edit/archive.
-   Target list/ICP selection.
-   Sender mailbox selection.
-   Message template selection.
-   Schedule and sending window.
-   Daily sending caps.
-   Approval and launch.
-   Pause/resume/stop.
-   Campaign status and performance.

### Sequence features

-   Ordered steps.
-   Channel per step.
-   Delay between steps.
-   Conditional steps.
-   Follow-up rules.
-   Exit conditions.
-   Per-contact enrollment status.
-   Version/snapshot of sequence used by each enrollment.

### Email integration

Candidate paths: - Gmail API for supported mailbox connection/sync/send
capabilities. - Microsoft Graph for supported Microsoft mailbox
operations. - A suitable email sending service if a separate sending
model is needed.

Do not assume connected-mailbox sending and bulk email infrastructure
are interchangeable. Verify provider permissions, quotas, sending
policies and commercial suitability.

### LinkedIn integration

Use only currently permitted/approved APIs and workflows consistent with
platform terms. Do not promise unrestricted automated connection
requests or messaging. If a capability is not permitted or unavailable,
support a manual workflow or omit it.

### Build

-   Campaign and sequence data model.
-   Sequence editor.
-   Enrollment state machine.
-   Scheduler and campaign worker.
-   Sender account limits.
-   Sending window/timezone handling.
-   Suppression/unsubscribe.
-   Bounce/complaint processing.
-   Idempotent send operation.
-   Message tracking and campaign metrics.

### Pre-send checks

Before every message: 1. Organization and campaign active. 2. Enrollment
still active and step due. 3. Contact not suppressed/unsubscribed. 4. No
reply/stop condition. 5. Mailbox connected and authorized. 6. Sending
limit and time window permit send. 7. Required approval exists. 8.
Idempotency operation has not already succeeded.

### Enrollment states

Active flow: `draft → active → waiting → completed`.

Interrupt/terminal: `replied`, `unsubscribed`, `bounced`, `paused`,
`failed`, `cancelled`.

### Acceptance criteria

-   User can create and approve a campaign.
-   Sequence steps execute at correct intervals/timezone.
-   Reply/opt-out/bounce stops future sends as configured.
-   Duplicate job retry does not send duplicate email.
-   Mailbox failure pauses or safely fails affected enrollments.
-   Provider events reconcile to message status.
-   Sending and compliance controls are enforced server-side.

------------------------------------------------------------------------

## 18. Module 11 --- Unified inbox and AI reply management

### Objective

Give the customer one place to manage supported conversations and avoid
losing replies.

### User-facing features

-   Conversation list.
-   Thread/message view.
-   Lead/company context.
-   Channel and mailbox labels.
-   Assignment to team member.
-   Open/closed/snoozed status.
-   Internal notes.
-   Reply draft and send.
-   AI reply classification.
-   Suggested response.
-   Human takeover.
-   Search and filters.

### Reply categories

-   Positive/meeting interest.
-   Negative/not interested.
-   Neutral/question.
-   Out-of-office.
-   Unsubscribe/opt-out.
-   Bounce/delivery failure.
-   Other/uncertain.

### Build

-   Canonical conversation and message model.
-   Mailbox synchronization.
-   Provider event deduplication.
-   Thread correlation.
-   Classification workflow.
-   Sequence stop rules.
-   Assignment and human handover.
-   AI draft generation with approval.

### Integrate

Gmail/Microsoft APIs and supported provider webhooks/polling. LinkedIn
inbox support only if access is permitted and technically available.

### Acceptance criteria

-   Incoming messages appear in the correct conversation.
-   Duplicate webhook events do not duplicate messages.
-   Classification is stored with confidence and model/version.
-   Unsubscribe and reply stop relevant sequences.
-   Human can take over and send a reply.
-   Sync failures are visible and recoverable.

------------------------------------------------------------------------

## 19. Module 12 --- Contacts, lists and lightweight CRM

### Objective

Provide a useful internal record of prospects and sales progress without
trying to recreate a full enterprise CRM.

### Features

-   Company and contact records.
-   Lead status and owner.
-   Lists/tags/custom fields.
-   Notes and activity timeline.
-   Tasks and reminders.
-   Deals/opportunities and stages.
-   Conversation history.
-   CSV import/export.
-   External CRM integration later.

### Build

-   CRM entities and APIs.
-   Lead ownership and assignment.
-   Pipeline stages.
-   Activity timeline.
-   Search, filtering and pagination.
-   CSV mapping and validation.
-   Duplicate resolution.
-   Audit trail.

### Initial lead statuses

Suggested configurable defaults: `new`, `researching`, `qualified`,
`contacted`, `replied`, `meeting_booked`, `opportunity`, `disqualified`,
`customer`.

### Acceptance criteria

-   User can manage contacts, companies, activities and deals.
-   Lead status changes are audited.
-   CSV import reports invalid/duplicate rows.
-   CRM records preserve source and conversation history.
-   Tenant boundaries apply to all CRM endpoints.

------------------------------------------------------------------------

## 20. Module 13 --- Analytics and agent performance

### Objective

Show whether the product creates usable prospects and sales outcomes,
not merely activity volume.

### Dashboard areas

**Prospecting** - Searches run. - Prospects discovered. - Unique
prospects after dedupe. - ICP-qualified prospects. - Enrichment success
and verification rate. - Data freshness and duplicate rate.

**Campaign health** - Sent/delivered where provider confirms. - Bounces
and complaints. - Replies and positive replies. - Opt-outs. - Supported
LinkedIn outcomes where available.

**Sales outcomes** - Meetings booked. - Qualified opportunities. -
Pipeline value. - Deals won where tracked. - Conversion by
campaign/source/ICP.

**Agent quality** - Runs completed/failed. - Task success rate. - Leads
processed. - Human intervention/approval rate. - Incorrect actions and
recovery events.

**Economics** - Cost per discovered prospect. - Cost per
enriched/verified prospect. - Cost per positive reply. - Cost per
qualified opportunity. - AI cost per workflow. - Gross margin by
plan/customer.

### Build

-   Shared event model.
-   Metric definitions.
-   Aggregation jobs.
-   Dashboard APIs.
-   Date filters/timezone.
-   Campaign/agent/source attribution.
-   Reconciliation against provider events.

### Rules

-   Distinguish sourced revenue from influenced revenue and touched
    revenue.
-   Do not claim revenue lift without repeatable customer evidence.
-   Email opens are unreliable and should not be a primary success
    metric.
-   Show data coverage and event source.

### Acceptance criteria

-   Dashboard metrics reconcile to stored/provider events.
-   Metric definitions are documented.
-   No double counting from repeated webhooks.
-   Timezone/date range behavior is consistent.
-   Attribution limitations are disclosed.

------------------------------------------------------------------------

## 21. Module 14 --- Workspace, team, integrations, billing and usage

This is the commercial and operational layer that makes the product
sellable.

### Workspace/team

-   Organization settings.
-   Members and roles.
-   Connected accounts.
-   Multiple agents and sender accounts.
-   Ownership and assignment controls.
-   Audit log access.

### Integrations

-   Provider account connections.
-   OAuth callback and token lifecycle.
-   Webhooks.
-   CRM integrations after internal CRM stabilizes.
-   REST API for customer integrations.
-   MCP can be considered after core workflows are stable; it is not an
    MVP dependency.

### Billing and usage

-   Subscription plan.
-   Feature/usage entitlements.
-   Credit balance view.
-   Usage history.
-   Reservation, settlement and refund.
-   Payment events.
-   Invoice/payment status where provider supports it.
-   Usage alerts and hard limits.

### Build

-   Internal usage ledger.
-   Entitlement checks.
-   Idempotent credit operations.
-   Provider account management.
-   Audit and admin support tooling.

### Integrate

-   Razorpay for India-focused payment flows and/or Stripe where
    supported and appropriate.
-   Verify payment webhook signatures and process events idempotently.

### Acceptance criteria

-   Owner can manage plan and payment state.
-   Usage ledger reconciles to provider operations.
-   Duplicate webhook cannot double-credit or double-charge.
-   Provider credentials can be disconnected/revoked.
-   Roles restrict integration and billing access.

------------------------------------------------------------------------

# PART IV --- TECHNICAL ARCHITECTURE AND ENGINEERING RULES

## 22. Agreed initial technology stack

  -----------------------------------------------------------------------
  Layer                   Choice                  Why
  ----------------------- ----------------------- -----------------------
  Frontend                React + Vite +          Familiar,
                          JavaScript              straightforward SPA

  UI                      Tailwind CSS            Fast consistent UI
                                                  development

  Backend                 Node.js + Express.js +  Simple modular API
                          JavaScript              server

  Database                PostgreSQL              Relational CRM,
                                                  campaigns, tenancy and
                                                  ledger

  ORM                     Prisma                  Schema/migrations and
                                                  data access

  Cache/jobs              Redis + BullMQ          Background processing
                                                  and scheduling

  Realtime                Socket.IO, selectively  Live job/inbox status

  AI                      OpenAI/Anthropic APIs   Avoid model-vendor
                          behind internal wrapper coupling

  Stateful agent          LangGraph.js only when  Multi-step
  workflows               justified               state/branching/human
                                                  checkpoints

  Deployment              Docker + Nginx          Repeatable deployment

  Monitoring              Sentry + structured     Errors and diagnostics
                          logs                    

  AI tracing              Langfuse if useful      Prompt/model/token
                                                  visibility
  -----------------------------------------------------------------------

### Explicit non-goals for MVP

-   No TypeScript requirement.
-   No Next.js.
-   No NestJS.
-   No microservices.
-   No Kubernetes.
-   No RabbitMQ unless a measured requirement emerges.
-   No second database.
-   No custom LLM training.
-   No proprietary global contact database.
-   No unapproved LinkedIn automation.

## 23. Recommended repository structure

``` text
project/
  frontend/
    src/
      app/
      components/
      features/
        auth/
        onboarding/
        icp/
        leads/
        signals/
        agents/
        campaigns/
        inbox/
        crm/
        analytics/
        settings/
      services/
      hooks/
      utils/
  backend/
    src/
      app.js
      server.js
      config/
      middleware/
      modules/
        auth/
        organizations/
        business-profile/
        icp/
        discovery/
        leads/
        enrichment/
        signals/
        scoring/
        agents/
        campaigns/
        sequences/
        mailboxes/
        inbox/
        crm/
        analytics/
        billing/
      providers/
        discovery/
        enrichment/
        verification/
        llm/
        email/
        search/
        payments/
      queues/
      workers/
      shared/
      database/
    prisma/
      schema.prisma
      migrations/
  docker-compose.yml
  README.md
```

Each backend module should follow a consistent internal pattern: -
`routes/` - `controller/` - `service/` - `repository/` where useful -
`validators/` - `jobs/` where applicable - `tests/`

Do not create folders for every layer if a module is trivial.
Consistency matters more than ceremony.

## 24. Database model --- core entity map

### Identity and tenancy

`users`, `organizations`, `memberships`, `invitations`,
`organization_settings`.

### Business and ICP

`business_profiles`, `business_profile_sources`, `icp_profiles`,
`icp_versions`.

### Prospecting

`companies`, `contacts`, `contact_points`, `leads`, `lead_sources`,
`saved_searches`, `enrichment_records`, `signals`.

### Agents

`agents`, `agent_runs`, `agent_run_steps`, `agent_schedules`,
`agent_approvals`.

### Outreach

`provider_accounts`, `mailboxes`, `campaigns`, `sequences`,
`sequence_steps`, `sequence_enrollments`, `conversations`, `messages`,
`message_events`, `suppressions`.

### CRM and commercial

`deals`, `activities`, `subscriptions`, `usage_ledger`,
`webhook_events`, `audit_logs`.

### Database rules

-   UUID primary keys.
-   UTC timestamps.
-   Tenant-owned records include `organization_id`.
-   Money uses integer minor units plus currency.
-   Usage ledger is append-only.
-   Provider-specific data can use JSONB, but query-critical fields
    remain typed columns.
-   Tenant-scoped dedupe; do not globally prevent two customers from
    managing the same prospect.
-   Index based on measured query patterns.
-   Define retention/deletion rules for provider data, messages, tokens,
    traces and backups.

## 25. API design

Base path: `/api/v1`.

Endpoint groups: - `/auth` - `/organizations` - `/business-profile` -
`/icps` - `/lead-searches` - `/leads` - `/signals` - `/agents` -
`/agent-runs` - `/mailboxes` - `/campaigns` - `/sequences` -
`/conversations` - `/messages` - `/deals` - `/activities` -
`/analytics` - `/billing` - `/webhooks`

API standards: - JSON request/response. - Schema validation on every
write endpoint. - Consistent error envelope and HTTP status codes. -
Pagination for large lists. - Request IDs for traceability. -
Authorization and tenant scoping on every resource. - Async endpoints
return job/resource IDs instead of waiting for long jobs. - Version the
API and event payloads.

Example queued search response:

``` json
{
  "data": {
    "searchId": "uuid",
    "status": "queued"
  },
  "meta": {
    "requestId": "req_123"
  }
}
```

A full OpenAPI specification should be generated/maintained as endpoints
are implemented. This roadmap defines the API surface, not every final
request schema.

## 26. Background jobs and event architecture

### Initial queues

  Queue                  Responsibility
  ---------------------- -------------------------------------------
  `website-analysis`     Fetch and analyze customer website
  `lead-discovery`       Search providers and normalize prospects
  `lead-enrichment`      Enrich contact/company fields
  `signal-monitoring`    Refresh supported signals
  `ai-processing`        Extraction, generation and classification
  `campaign-execution`   Schedule and execute sequence steps
  `mailbox-sync`         Sync mailbox messages
  `reply-processing`     Classify replies and apply stop rules
  `analytics`            Aggregate reporting metrics

### Job requirements

Every job should carry: - Organization ID. - Resource IDs. - Actor ID
where relevant. - Stable idempotency key. - Schema version. - Minimal
necessary payload.

Never place provider API keys or OAuth tokens in job payloads.

### Retry and failure

-   Retry transient timeout, 429 and eligible 5xx with bounded
    exponential backoff and jitter.
-   Respect provider `Retry-After`.
-   Do not retry permanent validation/auth/permission failures.
-   Apply provider-specific concurrency/rate limits.
-   Record sanitized errors.
-   Provide failed-job review and safe manual replay.

### Idempotency

Mandatory for: - Email sends. - Provider webhooks. - Payment webhooks. -
Credit reservation/settlement/refund. - Sequence-step execution. - Lead
creation from repeated provider results.

If a provider accepted a send but our process timed out before recording
the response, reconcile with provider state before retrying. Blind retry
can duplicate a message.

### Event names

Examples: - `lead.discovered.v1` - `lead.enrichment.completed.v1` -
`signal.detected.v1` - `agent.run.completed.v1` -
`campaign.approved.v1` - `sequence.step.due.v1` - `message.sent.v1` -
`message.replied.v1` - `message.bounced.v1` -
`contact.unsubscribed.v1` - `usage.settled.v1`

Use a transactional outbox for important database-to-queue events where
losing the event would leave inconsistent business state.

## 27. AI architecture

### Internal AI service

Expose a small internal service, for example: -
`generateText(task, input, options)` -
`generateStructuredOutput(task, input, schema, options)` -
`classify(task, input, allowedLabels, options)`

It centralizes: - Provider/model selection. - Timeouts and bounded
retries. - Token usage and estimated cost. - Prompt version. -
Structured output validation. - Trace IDs and sanitized errors.

### Use AI for

-   Website/business extraction.
-   ICP suggestions.
-   Natural-language search parsing.
-   Evidence summarization.
-   Personalization drafts.
-   Reply classification and draft suggestions.

### Use deterministic code for

-   Permissions.
-   Billing/credits.
-   Suppression and unsubscribe.
-   Sending limits and schedules.
-   Agent budgets.
-   State transitions.
-   Provider authorization.
-   Idempotency and side effects.

### AI quality controls

-   Prompt versioning.
-   Output schemas.
-   Evidence references.
-   Evaluation dataset.
-   Human approval.
-   Model/task cost budgets.
-   Token caps and context minimization.
-   Trace retention/redaction policy.

## 28. Provider integration strategy

### First integrations to evaluate

  -----------------------------------------------------------------------
  Capability              First candidate         Fallback/alternative
                                                  direction
  ----------------------- ----------------------- -----------------------
  B2B discovery           Apollo                  People Data Labs or
                                                  another licensed
                                                  provider

  Contact/company         Apollo enrichment if    People Data Labs/other
  enrichment              entitled                licensed provider

  Email verification      ZeroBounce or           Another verification
                          equivalent              vendor

  LLM                     OpenAI or Anthropic     Second provider only if
                                                  quality/availability
                                                  needs it

  Mailbox                 Gmail API               Microsoft Graph

  Payment                 Razorpay for India      Stripe where
                                                  supported/appropriate

  Monitoring              Sentry                  Standard logs/metrics
                                                  alongside
  -----------------------------------------------------------------------

### Provider evaluation must answer

1.  Which exact API endpoint is required?
2.  Does the account/plan include API access?
3.  Does search return contact data or only IDs/basic profiles?
4.  Is reveal/enrichment separately billed?
5.  Which geographies and fields are covered?
6.  What are rate limits and concurrency restrictions?
7.  What data may we store, display, export and retain?
8.  What are the provider's retry and webhook rules?
9.  What is cost per successful usable prospect?
10. How difficult is switching to a fallback?

Do not integrate Apollo, Clay, ZoomInfo, PhantomBuster, Amplemarket and
Lemlist simply because they appear in a competitor/tool ecosystem. Every
vendor needs a distinct, justified capability. We should own the core
sequence and CRM experience rather than pay for overlapping platforms
unless a short-term build-versus-buy case is proven.

------------------------------------------------------------------------

# PART V --- DELIVERY PLAN AND DEPENDENCIES

## 29. Recommended implementation sequence

The order below follows technical dependencies. Some tasks can overlap
after data/API contracts are stable.

### Phase 0 --- Foundation

**Build:** repository, frontend shell, API shell, database, migrations,
Redis, workers, logs, CI, local Docker.

**Exit:** clean setup and repeatable developer workflow.

### Phase 1 --- Identity and tenancy

**Build:** users, organizations, memberships, roles, invitations, tenant
middleware, audit foundation.

**Exit:** tenant isolation tests pass.

### Phase 2 --- Business understanding and ICP

**Build:** business profile, website analysis, evidence, ICP
builder/versioning.

**Exit:** customer can define and approve an ICP.

### Phase 3 --- Discovery foundation

**Build:** canonical search criteria, natural-language parser, provider
adapter, first provider, normalization, dedupe, search history, saved
lists and CSV.

**Exit:** customer can find and save traceable prospects.

### Phase 4 --- Enrichment, signals and scoring

**Build:** waterfall, verification, provenance, usage ledger, first
supported signals, rule-based scoring.

**Exit:** customer can understand data quality, fit and cost.

### Phase 5 --- Agents and AI assistance

**Build:** LLM wrapper, prompts/evaluations, personalization, agent
configuration, run lifecycle, budgets, approvals and pause/resume.

**Exit:** controlled agents can process prospects without unauthorized
actions.

### Phase 6 --- Mailbox and outbound

**Build:** OAuth connection, token lifecycle, campaign builder, sequence
model, scheduling, sending worker, suppression, bounce handling and
metrics.

**Exit:** approved test campaign sends reliably and stops when required.

### Phase 7 --- Inbox and reply intelligence

**Build:** mailbox sync, conversation threads, reply classification, AI
draft, assignment and sequence stop.

**Exit:** reply appears in correct conversation and prevents
inappropriate follow-ups.

### Phase 8 --- CRM, analytics and commercial readiness

**Build:** deals, activities, dashboards, billing/credits, integrations,
audit coverage and support tooling.

**Exit:** pilot customer can complete and reconcile the full workflow.

### Phase 9 --- Production hardening and pilot

**Build:** security/load tests, backup/restore, monitoring, incident
runbook, deployment/rollback, onboarding/support and pilot feedback
loop.

**Exit:** production readiness checklist passes and pilot evidence
supports launch decision.

## 30. Indicative MVP timeline

The source product roadmap estimates: - MVP 1A prospecting: 4--5
weeks. - MVP 1B outreach: 4--5 weeks. - MVP 1C launch readiness: 3--4
weeks. - Overall MVP: approximately 11--14 weeks for a small focused
team.

These are planning estimates, not guaranteed dates. The estimate assumes
timely provider access, a focused scope, experienced engineering
capacity and work that can overlap. Provider API limitations, LinkedIn
restrictions, compliance review, data quality and email deliverability
can materially extend the schedule.

### Suggested 12-week planning view

  ----------------------------------------------------------------------------
  Week                    Main focus                   Key output
  ----------------------- ---------------------------- -----------------------
  1                       Foundation                   Repo, DB, Redis, CI,
                                                       app shell

  2                       Auth/tenancy                 Login, organizations,
                                                       permissions

  3                       Business profile/ICP         Website analysis and
                                                       ICP

  4--5                    Discovery                    Provider adapter,
                                                       search, normalization,
                                                       saved leads

  6                       Enrichment/signals/scoring   Waterfall,
                                                       verification, score,
                                                       first signals

  7                       Agents/AI                    Agent runs, budgets, AI
                                                       personalization

  8--9                    Email/sequences              Mailbox, campaign,
                                                       sequence execution

  10                      Inbox/replies                Sync, classification,
                                                       stop rules

  11                      CRM/analytics/billing        Pipeline, reporting,
                                                       usage

  12                      Hardening/pilot              Security, recovery,
                                                       pilot and fixes
  ----------------------------------------------------------------------------

This is an aggressive sequence. If the team is small or inexperienced,
plan a longer period rather than reducing reliability requirements.

## 31. Module dependency map

``` text
Engineering foundation
        |
Authentication + Organizations + Tenant security
        |
Business profile
        |
ICP builder/versioning
        |
Lead discovery -------------------- Buying signals
        |                                  |
        +----------- Enrichment -----------+
                         |
                    Lead scoring
                         |
                  AI agents/controls
                         |
                 AI personalization
                         |
                 Mailbox integration
                         |
                Campaigns + sequences
                         |
                  Unified inbox
                         |
                   CRM + pipeline
                         |
                Analytics + billing
                         |
                Production readiness
```

Do not begin campaign automation before suppression, idempotency,
mailbox health and sequence stop rules are implemented. Do not build
predictive scoring before enough real conversion outcomes exist.

------------------------------------------------------------------------

# PART VI --- QUALITY, SECURITY AND LAUNCH

## 32. Cross-product non-functional requirements

### Reliability

-   Jobs can retry without duplicate side effects.
-   Provider errors are visible and recoverable.
-   Long-running tasks are asynchronous.
-   Campaigns and agents can be paused.
-   Database is the source of truth for business state.

### Security

-   Tenant isolation.
-   Role permissions.
-   Encrypted credentials.
-   Least-privilege OAuth scopes.
-   Secure secret handling.
-   Audit logs.
-   Input validation and rate limits.
-   SSRF protection for website fetching.
-   XSS-safe rendering.
-   Backup and key recovery plan.

### Compliance and trust

-   Suppression and unsubscribe enforcement.
-   Sending limits and sender-domain authentication guidance.
-   Market-specific outreach/privacy review.
-   Provider data licensing and retention.
-   Platform terms for LinkedIn and other channels.
-   Evidence-backed AI claims.
-   Clear data source/freshness display.

### Performance

-   Pagination for large data.
-   Database indexes based on query plans.
-   Bounded provider concurrency.
-   Background processing for expensive tasks.
-   Avoid loading entire lead lists in browser.
-   Monitor queue lag and API latency.

## 33. Testing plan

### Unit tests

-   Scoring rules.
-   ICP filter translation.
-   Suppression checks.
-   Sequence state transitions.
-   Credit arithmetic.
-   Permission decisions.
-   Provider normalization.

### Integration tests

-   PostgreSQL repositories and transactions.
-   API authorization.
-   Queue and worker behavior.
-   Provider 429/timeout/5xx/malformed response.
-   OAuth token refresh/revocation.
-   Webhook signature and deduplication.
-   Usage reservation/settlement.

### End-to-end tests

1.  Register and create organization.
2.  Configure business profile and ICP.
3.  Search with mocked/approved provider.
4.  Save and enrich lead.
5.  Inspect source and verification.
6.  Create campaign and approve message.
7.  Send through sandbox/test mailbox.
8.  Receive simulated reply.
9.  Confirm sequence stops.
10. Update CRM and view analytics.

### Mandatory negative tests

-   Cross-tenant data access attempt.
-   Duplicate webhook.
-   Duplicate send job.
-   Unsubscribe immediately before scheduled send.
-   Revoked mailbox token.
-   Provider rate limit and timeout.
-   Provider succeeds but application times out before recording
    response.
-   AI invalid JSON or unsupported factual claim.
-   Credit reservation succeeds but provider call fails.
-   Worker crashes mid-workflow.

## 34. Production readiness checklist

-   [ ] All critical user journeys work in staging.
-   [ ] Tenant isolation tests pass.
-   [ ] Role/permission tests pass.
-   [ ] No secrets in frontend bundles or logs.
-   [ ] OAuth credentials encrypted and revocable.
-   [ ] Provider timeouts/rate limits handled.
-   [ ] Idempotency verified for sends, webhooks and billing.
-   [ ] Suppression checked immediately before every send.
-   [ ] Reply and bounce stop rules tested.
-   [ ] Queue failure and manual replay documented.
-   [ ] Usage ledger reconciles to provider operations.
-   [ ] Database backup and restore tested.
-   [ ] Monitoring, alerts and ownership defined.
-   [ ] AI output validation and evidence checks implemented.
-   [ ] Load/security testing completed for expected launch volume.
-   [ ] Vendor data rights and market compliance reviewed.
-   [ ] Release and rollback procedure tested.
-   [ ] Pilot support and incident process defined.

------------------------------------------------------------------------

# PART VII --- PRODUCT METRICS AND COMMERCIAL VALIDATION

## 35. North-star outcome

The product should optimize for **qualified sales opportunities created
per customer at a sustainable cost**, not raw lead count or message
volume.

## 36. Success metrics

  -----------------------------------------------------------------------
  Area                    Metrics                 Why
  ----------------------- ----------------------- -----------------------
  Data quality            ICP relevance, usable   Does discovery produce
                          contact rate, verified  usable prospects?
                          email rate, freshness,  
                          duplicate rate          

  Prospecting             Search-to-save rate,    Is prospecting
                          enrichment success,     efficient?
                          cost per qualified      
                          prospect                

  Campaign health         Delivery, bounce,       Is outreach reliable
                          complaint, opt-out,     and relevant?
                          reply and positive      
                          reply                   

  Sales outcome           Meetings, qualified     Does workflow move
                          opportunities,          toward revenue?
                          pipeline, deals won     

  Agent quality           Task success, failure,  Is automation safe and
                          human intervention,     useful?
                          incorrect action,       
                          recovery                

  Economics               Cost per enriched lead, Can the product make
                          positive reply,         money?
                          opportunity and         
                          customer                

  Retention               Weekly active           Does the product
                          workspaces, repeat      deliver ongoing value?
                          campaign use, retained  
                          paid customers          
  -----------------------------------------------------------------------

## 37. Pilot strategy

Start with a small number of real B2B customers in a defined segment. Do
not launch to every industry simultaneously.

For each pilot: 1. Record customer ICP and baseline prospecting process.
2. Define a campaign and target cohort. 3. Track discovered, qualified
and contactable prospects. 4. Track delivered messages, replies,
positive replies and meetings. 5. Record provider and model costs. 6.
Compare time/cost against the customer's existing process. 7. Interview
users about relevance, trust and workflow friction. 8. Fix product
issues before adding new channels.

Measure positive replies and meetings per 100 eligible prospects, not
just messages sent. Track campaign-to-opportunity and
opportunity-to-revenue attribution. Separate sourced, influenced and
touched revenue.

Do not publish conversion or revenue-lift claims until repeatable
evidence supports them.

------------------------------------------------------------------------

# PART VIII --- POST-MVP EXPANSION ROADMAP

## 38. Stage 2 --- WhatsApp sales automation

### Objective

Add WhatsApp as a managed sales and customer conversation channel.

### Build

-   WhatsApp account connection and organization-level configuration.
-   Contact opt-in/consent records.
-   Approved template management.
-   Conversation inbox integration.
-   AI sales agent configuration and knowledge source.
-   Qualification and routing.
-   Follow-up rules.
-   Appointment booking.
-   Human handover.
-   CRM synchronization.
-   Delivery, reply and conversion analytics.

### Integrate

Official WhatsApp Business Platform through supported provider/API path.

### Critical rules

-   Follow opt-in, template approval and messaging-window requirements.
-   Keep human handover available.
-   Do not use unofficial bulk messaging tools.
-   Track template, delivery and conversation costs.

### Exit criteria

Customer can receive and respond to permitted WhatsApp conversations,
automate approved workflows, hand over to a human and reconcile messages
to CRM.

## 39. Stage 3 --- AI voice sales agent

### Objective

Add inbound/outbound phone conversations for qualification,
appointment/demo booking and follow-up.

### Build

-   Voice agent configuration.
-   Business knowledge and qualification flow.
-   Call campaign scheduling and eligibility.
-   Call outcome model.
-   Transcript and summary view.
-   Human transfer/handover.
-   CRM synchronization.
-   Call analytics and cost reporting.

### Integrate

Telephony, speech-to-text, text-to-speech and LLM providers. Reuse
existing provider-adapter principles; do not couple product workflow to
one voice vendor.

### Critical rules

-   Consent, calling rules, number registration and local regulations
    must be reviewed.
-   Respect do-not-call and customer suppression lists.
-   Provide human transfer and escalation.
-   Track per-call and per-minute cost.
-   Do not allow the voice agent to promise unsupported prices,
    guarantees or commitments.

### Exit criteria

A permitted call workflow can qualify, book or hand over a prospect;
transcripts/outcomes are traceable and costs reconcile.

## 40. Stage 4 --- AI marketing and social media management

### Objective

Help businesses plan, create, approve, schedule and measure organic
content.

### Build

-   Brand/business knowledge profile.
-   Brand voice and content rules.
-   Competitor/content research.
-   Content generation for supported platforms.
-   Content calendar.
-   Review and approval.
-   Asset library.
-   Publishing scheduler.
-   Performance analytics.

### Integrate

Official publishing APIs for supported platforms such as LinkedIn,
Instagram, Facebook and X, subject to current API access and
permissions.

### Exit criteria

Customer can create, approve and publish supported content and see
platform-reported results.

## 41. Stage 5 --- Marketing campaign and advertising management

### Objective

Add paid campaign planning and management with strong human controls.

### Build

-   Campaign brief and objective.
-   Audience segmentation.
-   Ad copy/creative suggestions.
-   Budget visibility and pacing.
-   Approval gates.
-   Campaign monitoring.
-   Lead attribution and ROI reporting.
-   Recommendations and alerts.

### Integrate

Meta Ads and Google Ads APIs for supported account and campaign
operations.

### Safety/business controls

-   Start with recommendations and approval, not unrestricted autonomous
    ad spend.
-   Require explicit budget limits and approval for material changes.
-   Record who approved and changed budgets.
-   Distinguish platform-reported conversions from verified CRM
    outcomes.

### Exit criteria

Customer can monitor and manage approved campaign operations and
reconcile spend/lead outcomes.

## 42. Stage 6 --- B2C acquisition

### Objective

Extend from B2B prospecting into consumer acquisition and retention
using customer-owned/connected first-party data.

### Build

-   Consumer segments.
-   Customer lifecycle and event model.
-   Product/catalog context.
-   Enquiry and conversion workflows.
-   Consent/preferences.
-   Eligible cart recovery.
-   Post-purchase follow-up.
-   Repeat-purchase/retention analytics.

### Integrate

Ecommerce and customer-data platforms, messaging channels and supported
payment/order systems.

### Important distinction

B2C consumer acquisition is not simply B2B Apollo search applied to
individuals. It requires first-party customer data, consent and
different segmentation/workflow design.

### Exit criteria

A connected business can segment its own eligible customers and run
traceable acquisition/retention workflows.

## 43. Stage 7 --- Human sales workforce management

### Objective

Connect AI prospecting with a human sales organization.

### Build

-   Employee accounts and hierarchy.
-   Team/manager roles.
-   Lead assignment and ownership.
-   Tasks, reminders and follow-up queues.
-   Demo/meeting/deal tracking.
-   AI-to-human handover.
-   Employee/team performance dashboards.
-   Manager reports and workload views.

### Exit criteria

Managers can assign and monitor work; employees can complete sales
tasks; AI and human activity share a traceable CRM timeline.

## 44. Stage 8 --- Founder WhatsApp assistant

### Objective

Allow founders and sales leaders to query authorized platform data and
receive useful alerts through WhatsApp.

### Build

-   Authorized WhatsApp identity mapping.
-   Permission-aware query layer.
-   Daily reports and scheduled digests.
-   Alerts for replies, demos, pipeline and sales activity.
-   Natural-language analytics queries.
-   Employee/campaign summaries.
-   Source links and timestamps.
-   Confirmation for consequential actions.

### Rules

-   Answer only from authorized platform data.
-   Show reporting time range and source.
-   Do not expose employee/customer data beyond the user's permissions.
-   Separate read-only reporting from write actions; require
    confirmation for changes.

### Exit criteria

An authorized founder can ask supported questions and receive accurate,
timestamped answers from platform records.

## 45. Stage 9 --- Advanced sales intelligence

### Objective

Improve prospecting and sales execution using actual customer outcomes.

### Build

-   Expanded signal sources.
-   Customer lookalikes.
-   Predictive scoring trained/evaluated on outcome data.
-   Sequence recommendations.
-   Campaign optimization.
-   Conversion prediction.
-   Revenue forecasting.
-   AI sales coaching.
-   Cross-channel attribution.
-   Customer-configurable workflows.

### Dependency

Do not build predictive claims before enough clean outcome data exists.
Begin with recommendations and transparent models; validate before
automation.

### Exit criteria

Recommendations improve measurable outcomes in controlled customer
evaluations and can be explained/audited.

------------------------------------------------------------------------

# PART IX --- KEY DECISIONS AND RISKS

## 46. Decisions to resolve before implementation

  -------------------------------------------------------------------------
  Decision                  Required answer         Why it matters
  ------------------------- ----------------------- -----------------------
  Initial ICP/customer      Which one or two B2B    Affects provider
  segment                   segments pilot first?   coverage and product
                                                    validation

  Launch geographies        India only initially or Data, privacy and
                            selected global         outreach rules
                            markets?                

  Discovery vendor          Exact API/plan and      Core product dependency
                            permitted use           and cost

  Enrichment/verification   Exact vendor waterfall  Contactability and unit
                                                    economics

  Email model               Connected mailboxes,    OAuth, deliverability,
                            sending provider, or    limits and architecture
                            both?                   

  LinkedIn scope            Which permitted         Prevents building
                            capabilities are        unsupported automation
                            actually available?     

  Authentication            Cookie session or       Security and frontend
                            bearer-token approach?  integration

  Pricing/credits           What event consumes     Billing and margin
                            credits and how is it   
                            priced?                 

  Initial scale             Workspaces,             Capacity and cost
                            leads/month, concurrent planning
                            agents, sends/day       

  Data retention            Which data is stored    Privacy, contracts and
                            and for how long?       deletion
  -------------------------------------------------------------------------

## 47. Main product and engineering risks

  ----------------------------------------------------------------------------
  Risk                    Impact                  Control
  ----------------------- ----------------------- ----------------------------
  Poor lead coverage      Product finds few       Test providers by
                          usable prospects        geography/persona; track
                                                  usable-contact yield

  Search/reveal confusion Customer expects emails Separate discovery and
                          that search API does    enrichment capabilities
                          not return              

  Provider cost           Unit economics become   Usage ledger and cost per
                          unworkable              successful outcome

  LinkedIn restrictions   Feature cannot be       Use only permitted access;
                          delivered as imagined   make unsupported actions
                                                  manual/omit

  Email deliverability    Messages bounce or      Authentication, controlled
                          damage sender           sending, limits,
                          reputation              bounce/complaint monitoring

  Duplicate sends         Customer trust and      Durable send operations and
                          compliance damage       reconciliation

  AI hallucinations       False claims damage     Evidence-grounded prompts,
                          reputation              schema validation and
                                                  approval

  Tenant data leakage     Severe security         Tenant-scoped queries and
                          incident                negative tests

  Scope creep             MVP never launches      Fixed acceptance criteria
                                                  and staged expansion

  Weak attribution        Misleading performance  Shared event IDs and
                          claims                  sourced/influenced/touched
                                                  distinction
  ----------------------------------------------------------------------------

## 48. Build-versus-integrate decision rule

Build a capability when it is: - Core to customer workflow or
differentiation. - Needed to control product behavior and data. - Likely
to change frequently with customer feedback. - Required for vendor
independence.

Integrate when it is: - A specialist infrastructure problem. - Expensive
to recreate. - Dependent on licensed datasets or platform access. - Not
itself the product's differentiation.

Do not buy multiple overlapping sales engagement platforms while also
building our own sequence engine unless there is a clear temporary
commercial reason.

------------------------------------------------------------------------

# PART X --- FINAL EXECUTION DIRECTIVE

## 49. What the team should build first

The first development target is **MVP 1A: a customer can define an ICP
and find, qualify, enrich and review traceable B2B prospects**.

The first vertical slice should be:

1.  Register and create organization.
2.  Complete business profile.
3.  Create and approve ICP.
4.  Search using canonical filters.
5.  Call one verified discovery provider through an adapter.
6.  Normalize and deduplicate results.
7.  Save selected prospects.
8.  Enrich selected records through one verified path.
9.  Show source, freshness and verification.
10. Calculate transparent fit score.
11. Review the results and measure provider cost.

Only after this slice works with real customer data should the team
expand into agents and outbound execution.

## 50. MVP release exit criteria

### MVP 1A --- Prospecting

Customer can define an ICP and find, qualify, enrich and review
traceable prospects. Provider usage and data quality are visible.

### MVP 1B --- Outreach

Customer can run controlled email and supported LinkedIn workflows,
manage conversations and stop sequences correctly on
reply/opt-out/bounce.

### MVP 1C --- Commercial launch

Customer can manage CRM, teams, billing/usage and analytics;
organization data is isolated; operational monitoring and recovery are
in place; metrics reconcile to actual events.

## 51. Final product direction

**First product:** Gojiberry-equivalent B2B sales prospecting and
automation platform.

**Core MVP workflow:** Business understanding → ICP → signals →
discovery → enrichment → scoring → AI agents → email and permitted
LinkedIn → sequences → unified inbox → reply management → CRM →
analytics.

**Expansion order:** WhatsApp → AI voice → social media marketing →
marketing campaigns → B2C → workforce management → founder WhatsApp
assistant → advanced intelligence.

**Engineering rule:** Build the simplest architecture that can reliably
deliver the workflow. Keep the core product and data model under our
control, integrate specialist providers behind adapters, and do not
expand scope until the current release meets its acceptance criteria and
has been validated with real customers.
