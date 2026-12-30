import {
  BarChart3,
  Bot,
  Building2,
  CheckSquare,
  Compass,
  CreditCard,
  Database,
  FileBarChart2,
  FileText,
  GitBranch,
  HelpCircle,
  Inbox,
  Kanban,
  Layers,
  LayoutDashboard,
  Mail,
  Megaphone,
  Plug,
  Radio,
  Search,
  Settings,
  Target,
  UserCheck,
  UserCircle,
  Users,
} from "lucide-react";

/**
 * Single source of truth for Briefberry workspace navigation, routes,
 * role visibility, and real backend availability.
 *
 * IMPORTANT: Never mark a module `available: true` unless its real backend API
 * and persisted data model are implemented. Frontend hiding is UX only —
 * every API enforces membership and permissions server-side.
 */
export const NAV_GROUPS = [
  {
    id: "overview",
    label: "Overview",
    defaultExpanded: true,
    items: [
      {
        id: "dashboard",
        path: "/dashboard",
        label: "Dashboard",
        Icon: LayoutDashboard,
        available: true,
        phase: "Phase A",
        milestone: "M02/M03",
        summary: "Central command centre for customer acquisition, workspace readiness, and live activity.",
      },
    ],
  },
  {
    id: "acquisition",
    label: "Acquisition",
    defaultExpanded: true,
    items: [
      {
        id: "discover-leads",
        path: "/discover-leads",
        label: "Discover Leads",
        Icon: Search,
        available: false,
        phase: "Phase A",
        milestone: "M04",
        summary: "Provider-backed people and company search translated from structured filters and ICPs.",
        capabilities: [
          "Natural-language & structured People/Companies search",
          "Filters for industry, geography, size, seniority, and keywords",
          "Deduplication, pagination, saved lists, and authorized CSV export",
          "Provider cost and verification-status disclosure",
        ],
        dependencies: [
          "Canonical Lead, Company & Contact Prisma models (M04-T001)",
          "Discovery adapter evaluation & sandbox credentials (Apollo / PDL)",
          "Async BullMQ `lead-discovery` queue & worker",
        ],
      },
      {
        id: "companies",
        path: "/companies",
        label: "Companies",
        Icon: Building2,
        available: false,
        phase: "Phase A",
        milestone: "M04",
        summary: "Organization directory storing normalized firmographics, sources, and associated contacts.",
        capabilities: [
          "Normalized company records with domain deduplication",
          "Source provenance and last-checked timestamps",
          "Linked decision-makers, buying signals, and deals",
        ],
        dependencies: ["Canonical Company model (M04-T001)", "Discovery & enrichment pipelines"],
      },
      {
        id: "saved-leads",
        path: "/saved-leads",
        label: "Saved Leads",
        Icon: Compass,
        available: false,
        phase: "Phase A",
        milestone: "M04",
        summary: "Reusable prospect lists linked to active ICP versions for enrichment and outreach.",
        capabilities: [
          "Named saved lists scoped per workspace",
          "Duplicate prevention across repeated searches",
          "ICP version attribution and authorized CSV import/export",
        ],
        dependencies: ["SavedList & Lead schema (M04-T001)", "Discovery & CSV endpoints"],
      },
      {
        id: "icps",
        path: "/icps",
        label: "Ideal Customer Profiles",
        Icon: Target,
        available: true,
        phase: "Phase A",
        milestone: "M03",
        summary: "Evidence-backed ICP builder with immutable version history and AI suggestions.",
      },
      {
        id: "buying-signals",
        path: "/buying-signals",
        label: "Buying Signals",
        Icon: Radio,
        available: false,
        phase: "Phase A",
        milestone: "M05",
        summary: "Supported intent events with source evidence, freshness, and explainable rule-based scoring.",
        capabilities: [
          "Hiring, funding, leadership, expansion, and tech-change signals",
          "Mandatory source citation, quote evidence, and detected timestamp",
          "Deterministic scoring breakdown and reason codes (M07)",
        ],
        dependencies: [
          "Signal source adapters & BullMQ `signal-monitoring` queue (M05)",
          "Deterministic scoring rules engine (M07)",
        ],
      },
      {
        id: "enrichment",
        path: "/enrichment",
        label: "Data Enrichment",
        Icon: Database,
        available: false,
        phase: "Phase A",
        milestone: "M06",
        summary: "Waterfall contact enrichment with field provenance, verification states, and idempotent retries.",
        capabilities: [
          "Verified, Unverified, Unknown, Invalid, and Pending states",
          "Field-level provider source and last-checked timestamp",
          "Retry failed jobs without duplicate credit charges",
        ],
        dependencies: [
          "Enrichment/verification adapter (e.g., ZeroBounce)",
          "Reserve/settle usage ledger & BullMQ `lead-enrichment` queue",
        ],
      },
    ],
  },
  {
    id: "engagement",
    label: "Engagement",
    defaultExpanded: false,
    items: [
      {
        id: "campaigns",
        path: "/campaigns",
        label: "Campaigns",
        Icon: Megaphone,
        available: false,
        phase: "Phase B",
        milestone: "M10",
        summary: "Controlled outbound email campaigns with sending limits, approval gates, and stop rules.",
        capabilities: [
          "Draft, Scheduled, Running, Paused, Completed, and Failed lifecycle",
          "Suppression and unsubscribe enforcement before every send",
          "Idempotent sending operations with reconciliation on timeouts",
        ],
        dependencies: [
          "Authorized mailbox OAuth (Gmail / Microsoft Graph)",
          "Durable `campaign-execution` queue & send-operation ledger",
        ],
      },
      {
        id: "sequences",
        path: "/sequences",
        label: "Email Sequences",
        Icon: GitBranch,
        available: false,
        phase: "Phase B",
        milestone: "M10",
        summary: "Multi-step outreach builder with wait windows, approval policy, and automatic stop triggers.",
        capabilities: [
          "Initial email, wait period, follow-up, and conditional stop steps",
          "Grounded personalization preview with supporting evidence",
          "Auto-stop on reply, bounce, unsubscribe, or manual pause",
        ],
        dependencies: ["AI personalization drafts (M09)", "Enrollment state machine (M10)"],
      },
      {
        id: "inbox",
        path: "/inbox",
        label: "Unified Inbox",
        Icon: Inbox,
        available: false,
        phase: "Phase B",
        milestone: "M11",
        summary: "Three-column reply workspace distinguishing AI classifications from human review.",
        capabilities: [
          "Interested, Not interested, Follow-up, Assigned, and Unsubscribed views",
          "Human takeover that stops active follow-ups",
          "AI reply drafts kept un-sent until approved",
        ],
        dependencies: ["Mailbox sync webhooks/polling", "BullMQ `reply-processing` queue (M11)"],
      },
      {
        id: "agents",
        path: "/agents",
        label: "AI Agents",
        Icon: Bot,
        available: false,
        phase: "Phase B",
        milestone: "M08",
        summary: "Governed prospecting, research, enrichment, and classification agents with approval limits.",
        capabilities: [
          "Schedule, pause/resume, and daily action cap controls",
          "Run history, sanitized error logs, and safe retry",
          "Hard limits preventing uncontrolled autonomous outreach",
        ],
        dependencies: ["Agent config & run-history schema (M08)", "Usage budget & approval policy"],
      },
    ],
  },
  {
    id: "crm",
    label: "Sales CRM",
    defaultExpanded: false,
    items: [
      {
        id: "contacts",
        path: "/contacts",
        label: "Contacts",
        Icon: UserCheck,
        available: false,
        phase: "Phase C",
        milestone: "M12",
        summary: "Unified contact directory with lead status, ownership, verification, and suppression state.",
        capabilities: ["Inline status updates", "Activity timeline & notes", "Suppression protection"],
        dependencies: ["Canonical Contact & Activity models (M12)"],
      },
      {
        id: "deals",
        path: "/deals",
        label: "Deals & Pipeline",
        Icon: Kanban,
        available: false,
        phase: "Phase C",
        milestone: "M12",
        summary: "Lightweight acquisition Kanban pipeline with persisted stage transitions.",
        capabilities: [
          "Default stages: New Lead → Qualified → Contacted → Interested → Meeting → Negotiation → Won/Lost",
          "Deal value, currency, owner, and next action tracking",
          "Optimistic drag-and-drop backed by persistent API updates & rollback",
        ],
        dependencies: ["Deal & PipelineStage Prisma models (M12)"],
      },
      {
        id: "tasks",
        path: "/tasks",
        label: "Tasks & Follow-ups",
        Icon: CheckSquare,
        available: false,
        phase: "Phase C",
        milestone: "M12",
        summary: "Assigned follow-ups, call reminders, and approval tasks linked to CRM entities.",
        capabilities: ["Due dates and priority filters", "Linked contact/deal context", "Team assignment"],
        dependencies: ["Task Prisma model & assignment API (M12)"],
      },
    ],
  },
  {
    id: "intelligence",
    label: "Intelligence",
    defaultExpanded: false,
    items: [
      {
        id: "analytics",
        path: "/analytics",
        label: "Analytics",
        Icon: BarChart3,
        available: false,
        phase: "Phase C",
        milestone: "M13",
        summary: "Discovery, enrichment, campaign, CRM, and agent metrics with explicit denominators.",
        capabilities: [
          "Date-range and campaign filters",
          "Delivery, bounce, reply, and pipeline conversion metrics",
          "Authorized CSV reporting exports",
        ],
        dependencies: ["BullMQ `analytics` aggregation queue (M13)", "Phase A/B event tables"],
      },
      {
        id: "reports",
        path: "/reports",
        label: "Reports",
        Icon: FileBarChart2,
        available: false,
        phase: "Phase C",
        milestone: "M13",
        summary: "Scheduled and exportable executive summaries for workspace stakeholders.",
        capabilities: ["Weekly pipeline snapshot", "Usage & cost breakdown", "Role-scoped exports"],
        dependencies: ["Analytics aggregation layer (M13)"],
      },
    ],
  },
  {
    id: "workspace",
    label: "Workspace",
    defaultExpanded: true,
    items: [
      {
        id: "business-profile",
        path: "/business-profile",
        label: "Business Profile",
        Icon: Layers,
        available: true,
        phase: "Phase A",
        milestone: "M02",
        summary: "Multi-page website crawl, offline OCR uploads, claim attribution, and approved snapshot.",
      },
      {
        id: "integrations",
        path: "/integrations",
        label: "Integrations",
        Icon: Plug,
        available: true,
        phase: "Phase A",
        milestone: "INT",
        summary: "Honest connection status for Sarvam AI and upcoming discovery, mailbox, and billing providers.",
      },
      {
        id: "members",
        path: "/members",
        label: "Members & Roles",
        Icon: Users,
        available: true,
        phase: "Phase A",
        milestone: "M01",
        summary: "Workspace team directory with server-enforced OWNER, ADMIN, MANAGER, and MEMBER RBAC.",
      },
      {
        id: "invitations",
        path: "/invitations",
        label: "Invitations",
        Icon: Mail,
        available: true,
        phase: "Phase A",
        milestone: "M01",
        requiresInvites: true,
        summary: "Single-use hashed workspace invitations scoped by role and expiry.",
      },
      {
        id: "billing",
        path: "/billing",
        label: "Billing & Usage",
        Icon: CreditCard,
        available: false,
        phase: "Phase C",
        milestone: "M14",
        requiresAdmin: true,
        summary: "Subscription plans, auditable credit ledger, and idempotent payment reconciliation.",
        capabilities: [
          "Current plan, available credits, and module consumption",
          "Estimated credit cost prior to chargeable operations",
          "Razorpay / Stripe webhook reconciliation",
        ],
        dependencies: ["UsageLedger & Subscription Prisma models (M14)", "Payment provider sandbox"],
      },
      {
        id: "settings",
        path: "/settings",
        label: "Workspace Settings",
        Icon: Settings,
        available: true,
        phase: "Phase A",
        milestone: "M01",
        summary: "Organization profile, timezone, locale, and workspace governance.",
      },
      {
        id: "audit",
        path: "/audit",
        label: "Audit Log",
        Icon: FileText,
        available: true,
        phase: "Phase A",
        milestone: "M01",
        requiresAudit: true,
        summary: "Chronological security-sensitive event log scoped to the active organization.",
      },
    ],
  },
];

export const UTILITY_ITEMS = [
  {
    id: "help",
    path: "/help",
    label: "Help & Support",
    Icon: HelpCircle,
    available: true,
    phase: "Phase A",
    milestone: "Docs",
    summary: "Quick-start checklist, role definitions, and troubleshooting notes.",
  },
  {
    id: "profile",
    path: "/profile",
    label: "Account Profile",
    Icon: UserCircle,
    available: true,
    phase: "Phase A",
    milestone: "M01",
    summary: "Your authenticated identity and active workspace memberships.",
  },
];

export const ALL_NAV_ITEMS = [
  ...NAV_GROUPS.flatMap((group) => group.items),
  ...UTILITY_ITEMS,
];

export const PATH_TO_TAB = {
  "/workspace": "business-profile",
  "/onboarding": "onboarding",
  ...Object.fromEntries(ALL_NAV_ITEMS.map((item) => [item.path, item.id])),
};

export const TAB_TO_PATH = {
  onboarding: "/onboarding",
  ...Object.fromEntries(ALL_NAV_ITEMS.map((item) => [item.id, item.path])),
};

export function getNavItemById(id) {
  return ALL_NAV_ITEMS.find((item) => item.id === id) || null;
}

export function isItemVisibleForRole(item, { canReadInvites, canReadAudit, canManageBilling }) {
  if (item.requiresInvites && !canReadInvites) return false;
  if (item.requiresAudit && !canReadAudit) return false;
  if (item.requiresAdmin && !canManageBilling) return false;
  return true;
}

export const PHASE_BADGE_STYLES = {
  "Phase A": "bg-brand-soft text-brand-strong",
  "Phase B": "bg-[#e6f0ff] text-[#1b4f9c]",
  "Phase C": "bg-[#fff6e5] text-[#9a6300]",
};

export const OUT_OF_SCOPE_ITEMS = [
  "WhatsApp agent",
  "Voice agent",
  "Social publishing",
  "Ad campaign management",
  "B2C acquisition",
  "Sales workforce portal",
  "Founder WhatsApp assistant",
  "Predictive intelligence",
];
