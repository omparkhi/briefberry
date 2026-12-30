import { ArrowRight } from "lucide-react";
import { StatusBadge } from "./StatusBadge.jsx";

const DEFAULT_STAGES = [
  {
    key: "discovered",
    label: "Discovered",
    rule: "Normalized unique leads saved from M04 discovery searches.",
    value: null,
    tab: "discover-leads",
    path: "/discover-leads",
    milestone: "M04",
  },
  {
    key: "qualified",
    label: "Qualified",
    rule: "Leads meeting active ICP criteria and scoring threshold (M07).",
    value: null,
    tab: "buying-signals",
    path: "/buying-signals",
    milestone: "M07",
  },
  {
    key: "contacted",
    label: "Contacted",
    rule: "Eligible, non-suppressed contacts enrolled and sent Step 1 (M10).",
    value: null,
    tab: "campaigns",
    path: "/campaigns",
    milestone: "M10",
  },
  {
    key: "replied",
    label: "Replied",
    rule: "Contacts with at least one verified inbound reply synced (M11).",
    value: null,
    tab: "inbox",
    path: "/inbox",
    milestone: "M11",
  },
  {
    key: "converted",
    label: "Converted",
    rule: "Opportunities marked Won or Meeting Scheduled in CRM (M12).",
    value: null,
    tab: "deals",
    path: "/deals",
    milestone: "M12",
  },
];

export function AcquisitionFunnel({ stages = DEFAULT_STAGES, onNavigateTab }) {
  const hasAnyData = stages.some((stage) => typeof stage.value === "number");
  const topValue = hasAnyData ? Math.max(1, stages[0].value || 0) : 1;

  return (
    <div className="space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {stages.map((stage, index) => {
          const isNumeric = typeof stage.value === "number";
          const pct = isNumeric ? Math.round((stage.value / topValue) * 100) : 0;
          const prev = index > 0 ? stages[index - 1].value : null;
          const stepRate =
            isNumeric && typeof prev === "number" && prev > 0
              ? `${Math.round((stage.value / prev) * 100)}%`
              : "—";

          return (
            <button
              key={stage.key}
              type="button"
              onClick={() => onNavigateTab(stage.tab, stage.path)}
              title={stage.rule}
              className="group flex cursor-pointer flex-col justify-between rounded-[12px] border border-default bg-[#faf9fe] p-3.5 text-left transition-colors hover:border-strong hover:bg-surface"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-secondary">{stage.label}</span>
                <StatusBadge variant={isNumeric ? "brand" : "neutral"}>
                  {stage.milestone}
                </StatusBadge>
              </div>

              <div className="mt-3 font-heading text-[20px] font-medium tabular-nums text-heading">
                {isNumeric ? stage.value.toLocaleString() : "—"}
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e9e4ff]">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-300"
                  style={{ width: isNumeric ? `${Math.max(4, pct)}%` : "0%" }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                <span>{index === 0 ? "Top of funnel" : `Conv: ${stepRate}`}</span>
                <ArrowRight className="h-3 w-3 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
              </div>
            </button>
          );
        })}
      </div>

      {!hasAnyData && (
        <p className="text-[12px] text-muted">
          Stage counts activate once Discovery (M04), Scoring (M07), Outreach (M10), Inbox (M11),
          and CRM (M12) emit real workspace events. Hover any stage to inspect its counting rule.
        </p>
      )}
    </div>
  );
}

export default AcquisitionFunnel;
