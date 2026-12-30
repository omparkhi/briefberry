import { ArrowRight, Sparkles } from "lucide-react";
import { DetailDrawer } from "./DetailDrawer.jsx";
import { StatusBadge } from "./StatusBadge.jsx";

export function AskBarryDrawer({ open, onClose, insights = [], organizationName, onNavigateTab }) {
  return (
    <DetailDrawer
      open={open}
      onClose={onClose}
      title="Ask Barry"
      subtitle={
        organizationName
          ? `Grounded recommendations for ${organizationName}`
          : "Workspace-grounded acquisition guidance"
      }
      footer={
        <span className="text-[11.5px] text-muted">
          Free-form AI chat is gated until the dedicated contextual assistant endpoint is approved.
        </span>
      }
    >
      <div className="space-y-4">
        <div className="rounded-[12px] border border-default bg-brand-soft/60 p-3.5 text-[12.5px] leading-relaxed text-secondary">
          <div className="flex items-center gap-1.5 font-medium text-brand-strong">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Grounded in real workspace data
          </div>
          <p className="mt-1">
            Barry only surfaces recommendations backed by your live Business Profile, ICPs,
            invitations, and audit state. No insights are fabricated.
          </p>
        </div>

        {insights.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-default bg-[#faf9fe] p-5 text-center text-[13px] text-muted">
            Your workspace setup looks healthy. Additional insights will appear as Lead Discovery,
            Signals, and Campaigns go live.
          </div>
        ) : (
          <ul className="space-y-3">
            {insights.map((insight) => (
              <li
                key={insight.id}
                className="rounded-[12px] border border-default bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-heading text-[14px] font-medium text-heading">
                    {insight.title}
                  </h3>
                  <StatusBadge
                    variant={
                      insight.priority === "High"
                        ? "warning"
                        : insight.priority === "Action"
                          ? "brand"
                          : "neutral"
                    }
                  >
                    {insight.priority}
                  </StatusBadge>
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-secondary">
                  {insight.explanation}
                </p>
                <p className="mt-2 text-[11.5px] text-muted">Evidence: {insight.evidence}</p>
                {insight.action && (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateTab(insight.action.tab, insight.action.path);
                      onClose();
                    }}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1 text-[12.5px] font-semibold text-brand hover:text-brand-hover"
                  >
                    {insight.action.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </DetailDrawer>
  );
}

export default AskBarryDrawer;
