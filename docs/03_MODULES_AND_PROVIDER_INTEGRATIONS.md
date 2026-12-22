    # 03 --- Modules and Provider Integrations

Vendor selections below are **candidates**. Verify current official API
documentation, account-level access, pricing, rate limits, data rights,
geography and terms before coding against them.

## 1. Business profile and ICP

**Build:** company profile, website submission/fetching, extracted
product/service context, editable ICP, exclusions and version history.
**Use:** LLM API for structured extraction; controlled crawler/HTML
parser or search API for public site research. **Rules:** website
content is untrusted input; respect robots/terms/access restrictions; AI
proposes edits but does not silently overwrite approved ICP.

## 2. Lead discovery

**Candidate:** Apollo first to evaluate for B2B company/person search.
Alternatives to evaluate include People Data Labs, other licensed data
vendors and customer CSV import. **Build:** natural-language
query-to-filter parser, search UI, filters, saved searches/lists,
provider adapter, normalization, deduplication, source history, usage
accounting. **Provider operations:** people search, company search,
capability check and health check. **Important:** do not assume search
reveals email/phone. Search and contact reveal/enrichment may be
separate endpoints, entitlements or charges. Keep unavailable fields
null. Store provider ID, source and observed time.

## 3. Enrichment and verification

**Candidates:** Apollo enrichment if enabled for selected plan; People
Data Labs or another licensed provider as fallback; ZeroBounce or
equivalent for email verification. **Build:** waterfall orchestration,
field-level provenance, confidence/status, stop conditions, retry, usage
ledger and manual re-enrichment. Never mark an email verified just
because a data provider returned it. Do not overwrite higher-quality
verified data with lower-confidence data. Prevent duplicate billing on
retries.

## 4. Buying signals

Possible sources: licensed provider signals, public funding/news, job
postings, company announcements, website changes or supported technology
data. **Build:** signal type, company/contact, evidence URL,
observed/published time, confidence, expiry, ICP matching and dedupe. Do
not promise universal visitor identification, complete intent coverage
or real-time monitoring unless provider capability and legal basis are
proven.

## 5. Lead scoring

Build transparent rule-based scoring first: ICP fit,
role/geography/industry, data quality, supported signal recency and
engagement. Store score version and reason codes. Do not treat email
opens as reliable buying intent or build predictive ML without outcome
data.

## 6. AI agents

**Build:** agent configuration, allowed tools, ICP assignment, schedule,
budget, run history, pause/resume, approval policy and audit trail.
**Use:** direct OpenAI/Anthropic SDK for simple
extraction/generation/classification. LangGraph.js only for stateful
multi-step workflows with branching or human checkpoints. BullMQ
schedules and executes jobs; it is not the agent framework. AI cannot
bypass permissions, suppression, budgets or send controls.

## 7. Email outreach

**Build:** campaign/sequence builder, message templates, approval,
sending windows, per-mailbox limits, suppression, unsubscribe, status
and analytics. **Integrate:** Gmail API and Microsoft Graph for
supported mailbox connect/sync. Evaluate separate sending infrastructure
only if required; mailbox sending and bulk email delivery are different
products. Handle OAuth scopes, encrypted refresh tokens, revocation,
webhooks/polling, bounce, complaint and reply. Guide customers on
SPF/DKIM/DMARC. Never promise inbox placement.

## 8. LinkedIn

Use only current permitted/approved APIs and workflows consistent with
platform terms. If an API does not permit an action, make it manual or
omit it. Do not build scraping/browser automation designed to evade
platform controls.

## 9. Inbox and CRM

**Build:** conversation/message model, thread sync, assignment, internal
notes, reply categories, AI drafts, human takeover, contacts, companies,
lead status, tasks, deals, activities and attribution.

## 10. Billing

**Build:** plans/entitlements, append-only usage ledger, reservations,
settlement, refunds and reconciliation. **Integrate:** Razorpay for
India-focused flows and/or Stripe where supported and suitable. Verify
webhook signatures and deduplicate payment events.

## Provider decision checklist

For each provider document: official docs URL/date; exact endpoint;
plan/access; search vs reveal; geography/field coverage; pricing unit;
rate limits/pagination; data license/retention; webhook/polling;
error/retry behavior; deletion obligations; fallback and switching cost.

**Initial recommendation:** start with one discovery provider (evaluate
Apollo), one enrichment/verification path, one LLM provider and one
mailbox path. Add vendors only after measuring coverage gaps and cost.
Too many early integrations create maintenance without proving demand.
