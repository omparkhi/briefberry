import { Info } from "lucide-react";

export function MetricCard({
  label,
  value,
  subtext,
  Icon,
  tooltip,
  badge = null,
  onClick = null,
  unavailable = false,
  accent = false,
}) {
  const Wrapper = onClick ? "button" : "article";
  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick || undefined}
      className={`flex h-full w-full flex-col justify-between rounded-[14px] border p-4 text-left transition-colors duration-150 ${
        accent
          ? "border-ink bg-surface-dark text-on-dark"
          : "border-default bg-surface text-primary hover:border-strong"
      } ${onClick ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30" : ""}`}
    >
      <div className="flex w-full items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`truncate text-[12.5px] font-medium ${
              accent ? "text-on-dark-muted" : "text-muted"
            }`}
          >
            {label}
          </span>
          {tooltip && (
            <span
              title={tooltip}
              aria-label={tooltip}
              className={`shrink-0 ${accent ? "text-on-dark-muted/80" : "text-muted/70"}`}
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
        </div>
        {Icon && (
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-tile ${
              accent ? "bg-white/10 text-accent" : "bg-brand-soft text-brand"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>

      <div className="mt-3">
        <div
          className={`font-heading text-[22px] font-medium leading-tight tabular-nums ${
            accent
              ? "text-on-dark"
              : unavailable
                ? "text-muted"
                : "text-heading"
          }`}
        >
          {value}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
          <span
            className={`text-[12px] ${
              accent ? "text-on-dark-muted" : "text-muted"
            }`}
          >
            {subtext}
          </span>
          {badge}
        </div>
      </div>
    </Wrapper>
  );
}

export default MetricCard;
