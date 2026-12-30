import { CheckCircle2, Clock, Plug } from "lucide-react";
import { SectionHeader } from "./SectionHeader.jsx";
import { StatusBadge } from "./StatusBadge.jsx";

const INTEGRATIONS = [
  {
    id: "sarvam",
    name: "Sarvam AI",
    category: "AI Extraction & ICP",
    milestone: "Active (M02 / M03)",
    state: "CONFIGURED",
    description:
      "Server-side integration using sarvam-105b on /v2/chat/completions for business profile extraction and ICP suggestions. API keys remain strictly server-side.",
  },
  {
    id: "apollo",
    name: "Apollo",
    category: "Lead Discovery",
    milestone: "M04 — To Evaluate",
    state: "NOT_CONNECTED",
    description:
      "Candidate provider for people and company search, firmographics, and discovery filter mapping.",
  },
  {
    id: "pdl",
    name: "People Data Labs",
    category: "Discovery & Enrichment",
    milestone: "M04 / M06 — To Evaluate",
    state: "NOT_CONNECTED",
    description:
      "Candidate secondary provider for enrichment waterfall and contact normalization.",
  },
  {
    id: "zerobounce",
    name: "ZeroBounce",
    category: "Email Verification",
    milestone: "M06 — To Evaluate",
    state: "NOT_CONNECTED",
    description:
      "Candidate SMTP verification adapter required before labeling contacts Verified.",
  },
  {
    id: "gmail",
    name: "Gmail / Google Workspace",
    category: "Mailbox & Sync",
    milestone: "M10 / M11 — Planned",
    state: "NOT_CONNECTED",
    description:
      "Authorized OAuth mailbox connection required before outbound sequences and reply sync.",
  },
  {
    id: "m365",
    name: "Microsoft Graph",
    category: "Mailbox & Sync",
    milestone: "M10 / M11 — Planned",
    state: "NOT_CONNECTED",
    description:
      "Authorized Outlook / Microsoft 365 mailbox connection for sending and unified inbox.",
  },
  {
    id: "payments",
    name: "Razorpay / Stripe",
    category: "Billing & Payments",
    milestone: "M14 — Planned",
    state: "NOT_CONNECTED",
    description:
      "Subscription billing and idempotent credit top-ups with webhook signature verification.",
  },
];

const STATE_BADGE = {
  CONFIGURED: { label: "Server adapter active", variant: "success", Icon: CheckCircle2 },
  NOT_CONNECTED: { label: "Not connected", variant: "neutral", Icon: Clock },
};

export function IntegrationsView({ role }) {
  const canConfigure = role === "OWNER" || role === "ADMIN";

  return (
    <section className="space-y-5 font-body">
      <div className="rounded-[16px] border border-default bg-surface p-6">
        <SectionHeader
          title="Integrations & connected providers"
          description="Honest runtime status for Briefberry adapters. Provider secrets and OAuth tokens are never exposed to the browser."
          badge={<StatusBadge variant={canConfigure ? "brand" : "neutral"}>{role}</StatusBadge>}
        />

        {!canConfigure && (
          <p className="mt-3 rounded-[10px] border border-default bg-[#faf9fe] px-3.5 py-2.5 text-[12.5px] text-muted">
            Only <strong>OWNER</strong> and <strong>ADMIN</strong> roles can manage workspace
            integrations when provider OAuth flows launch.
          </p>
        )}

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {INTEGRATIONS.map((item) => {
            const meta = STATE_BADGE[item.state] || STATE_BADGE.NOT_CONNECTED;
            const StateIcon = meta.Icon;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-[14px] border border-default bg-surface p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-tile bg-brand-soft text-brand">
                        <Plug className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-heading text-[14.5px] font-medium text-heading">
                          {item.name}
                        </h3>
                        <p className="text-[11.5px] text-muted">{item.category}</p>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-[12.5px] leading-relaxed text-secondary">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-default pt-3">
                  <span className="text-[11.5px] text-muted">{item.milestone}</span>
                  <StatusBadge variant={meta.variant}>
                    <StateIcon className="h-3 w-3" aria-hidden="true" />
                    {meta.label}
                  </StatusBadge>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default IntegrationsView;
