import { BarChart3 } from "lucide-react";
import { EmptyState } from "./EmptyState.jsx";

const SERIES_META = [
  { key: "discovered", label: "Leads discovered", color: "#6246E5" },
  { key: "qualified", label: "Leads qualified", color: "#8B75F3" },
  { key: "sent", label: "Emails sent", color: "#4A4560" },
  { key: "replied", label: "Replies received", color: "#89B82E" },
  { key: "opportunities", label: "Opportunities created", color: "#12693E" },
];

export function PerformanceChart({ series = [], range = "30d", onRangeChange }) {
  const hasData = Array.isArray(series) && series.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-secondary">
          {SERIES_META.map((item) => (
            <span key={item.key} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.label}
            </span>
          ))}
        </div>

        <div className="inline-flex rounded-full bg-[#f4f3f7] p-0.5">
          {[
            { id: "7d", label: "7D" },
            { id: "30d", label: "30D" },
            { id: "90d", label: "90D" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onRangeChange?.(opt.id)}
              className={`cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                range === opt.id
                  ? "bg-surface text-heading shadow-[0_1px_2px_rgba(32,27,48,0.08)]"
                  : "text-muted hover:text-heading"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {!hasData ? (
        <EmptyState
          compact
          Icon={BarChart3}
          title="No time-series performance data yet"
          description={`Historical acquisition metrics for the selected ${range.toUpperCase()} window will render here once Lead Discovery (M04), Email Sequences (M10), and Analytics aggregation (M13) are connected.`}
        />
      ) : (
        <div className="h-[220px] w-full">
          <svg viewBox="0 0 800 200" className="h-full w-full" role="img" aria-label="Acquisition performance chart">
            <line x1="20" y1="180" x2="780" y2="180" stroke="#E6E0FF" strokeWidth="1" />
          </svg>
        </div>
      )}
    </div>
  );
}

export default PerformanceChart;
