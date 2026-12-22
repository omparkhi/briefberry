# 01 --- Product Requirements

## Product

Build a multi-tenant B2B sales prospecting and engagement SaaS. A
customer configures its business and ideal customer profile (ICP),
discovers companies and decision-makers, enriches and qualifies leads,
drafts personalized outreach, runs controlled sequences, manages replies
in one inbox, and tracks CRM outcomes.

This is not merely an AI email writer or a wrapper around Apollo/Clay.
External vendors supply specialist data/infrastructure; our application
owns the workflow and customer experience.

## Target customers

Initial: B2B founders, SMBs, agencies and sales teams. Geography: India
and global markets, subject to provider coverage and market-specific
compliance.

## MVP core journey

1.  Register and create an organization/workspace.
2.  Configure business profile and editable ICP.
3.  Search companies and decision-makers.
4.  Save and deduplicate leads.
5.  Enrich contact/company data and show source/verification status.
6.  Score leads with explainable reasons.
7.  Create email campaign and sequence.
8.  Connect an authorized mailbox.
9.  Generate and approve personalized messages.
10. Send within limits and compliance rules.
11. Sync/classify replies and stop follow-ups when required.
12. Manage leads/deals in lightweight CRM.
13. View discovery, campaign, agent and pipeline analytics.

## MVP modules

  -----------------------------------------------------------------------
  Module                              MVP scope
  ----------------------------------- -----------------------------------
  Auth/workspaces                     Signup, login, organizations,
                                      invitations, roles

  Business profile/ICP                Website analysis, editable company
                                      context, ICP and exclusions

  Lead discovery                      Provider-backed people/company
                                      search, filters, saved lists, CSV

  Enrichment                          Email/company/contact fields,
                                      verification status, provenance

  Signals                             Initial supported signals with
                                      evidence and freshness

  Scoring                             Transparent rule-based score and
                                      reason codes

  AI assistance                       Search parsing, research summary,
                                      personalization, reply
                                      classification

  Agents                              Configuration, schedules, run
                                      history, pause/resume, approval
                                      limits

  Email                               Mailbox connection, campaign,
                                      sequence, send, bounce/reply sync

  Inbox                               Threads, classification,
                                      assignment, human takeover

  CRM                                 Companies, contacts, lead statuses,
                                      tasks, deals, activities

  Analytics                           Search, enrichment, sending, reply
                                      and pipeline metrics

  Billing/usage                       Plans, usage ledger, credits and
                                      payment integration
  -----------------------------------------------------------------------

## Release sequence

-   MVP-A: identity, business profile, ICP, discovery, enrichment,
    scoring, initial signals.
-   MVP-B: AI personalization, mailbox integration, campaigns,
    sequences, sending and inbox.
-   MVP-C: CRM, analytics, billing, integrations and production
    hardening.

## Later, not MVP

WhatsApp agent, voice agent, social publishing, ad campaign management,
B2C acquisition, sales workforce portal, founder WhatsApp assistant and
predictive intelligence. Do not build these in parallel with the MVP.

## Roles

Owner: all workspace settings and billing. Admin: members/integrations.
Manager: campaigns, leads, agents and team reporting. Member:
assigned/shared work. Every API must enforce membership and permission;
frontend hiding is not authorization.

## Non-functional requirements

Tenant isolation; reliable retries without duplicate sends/charges;
auditability; cost tracking; pagination; secure secrets;
provider-independent adapters; observability; retention/deletion rules.

## Product invariants

-   Never send to suppressed/unsubscribed contacts.
-   Stop sequence on qualifying reply, bounce, unsubscribe or manual
    stop.
-   Never label data verified without a verification result.
-   Show source and last-checked timestamp for external data.
-   Never invent signals or unsupported personalization claims.
-   AI drafts are not sent until configured approval policy passes.
-   Credits must be traceable and idempotent.

## MVP acceptance

A staging customer completes the entire journey with real test provider
credentials. Tenant isolation, provider failure handling, idempotent
sends/credits, suppression, reply sync, sequence stopping, usage
reconciliation and operational alerts must all be tested.
