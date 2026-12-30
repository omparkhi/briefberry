import { ArrowRight, CheckCircle2, Info, Lock } from "lucide-react";
import { mapIcpToProviderFilters } from "../../lib/icpProviderMapping.js";
import { OUT_OF_SCOPE_ITEMS, PHASE_BADGE_STYLES } from "../../lib/workspaceModules.js";
import { SectionHeader } from "./SectionHeader.jsx";
import { StatusBadge } from "./StatusBadge.jsx";

export function ModuleAvailabilityView({
  moduleItem,
  icps = [],
  onNavigateTab,
}) {
  if (!moduleItem) return null;
  const Icon = moduleItem.Icon;
  const phaseCls = PHASE_BADGE_STYLES[moduleItem.phase] || "bg-[#f4f3f7] text-muted";
  const isDiscovery = moduleItem.id === "discover-leads";
  const activeIcps = Array.isArray(icps) ? icps.filter((i) => i.status === "ACTIVE") : [];

  return (
    <div className="space-y-5 font-body">
      <section className="rounded-[16px] border border-default bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-brand-soft text-brand">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-[22px] font-medium tracking-[-0.02em] text-heading">
                  {moduleItem.label}
                </h1>
                <span className={`rounded-full px-2.5 py-0.5 text-badge font-semibold ${phaseCls}`}>
                  {moduleItem.phase} · {moduleItem.milestone}
                </span>
                <StatusBadge variant="neutral">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Not yet connected
                </StatusBadge>
              </div>
              <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-secondary">
                {moduleItem.summary}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab("dashboard", "/dashboard")}
              className="cursor-pointer rounded-button border border-default bg-surface px-4 py-2 text-[13px] font-medium text-primary transition-colors hover:border-strong"
            >
              Back to Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("icps", "/icps")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-button bg-surface-dark px-4 py-2 text-[13px] font-medium text-on-dark transition-colors hover:bg-ink-hover"
            >
              Manage ICPs
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-[12px] border border-default bg-[#faf9fe] px-4 py-3 text-[12.5px] text-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          <span>
            This module is intentionally shown as unavailable until its backend API, database
            models, and verified provider integrations are implemented. Briefberry never displays
            simulated leads, unverified contacts, or fake sending controls.
          </span>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="rounded-[12px] border border-default bg-surface p-4">
            <h2 className="font-heading text-[14.5px] font-medium text-heading">
              Planned capabilities
            </h2>
            <ul className="mt-3 space-y-2">
              {(moduleItem.capabilities || []).map((cap) => (
                <li key={cap} className="flex items-start gap-2 text-[13px] text-secondary">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[12px] border border-default bg-surface p-4">
            <h2 className="font-heading text-[14.5px] font-medium text-heading">
              Backend dependencies required
            </h2>
            <ul className="mt-3 space-y-2">
              {(moduleItem.dependencies || []).map((dep) => (
                <li key={dep} className="flex items-start gap-2 text-[13px] text-muted">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#CFC4FA]" aria-hidden="true" />
                  <span>{dep}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {isDiscovery && (
        <section className="rounded-[16px] border border-default bg-surface p-6">
          <SectionHeader
            title="Live ICP → provider filter preview"
            description="Pulled from your real workspace ICPs using mapIcpToProviderFilters(). No provider is connected yet, so filters are preview-only."
          />
          {activeIcps.length === 0 ? (
            <p className="mt-4 text-[13px] text-muted">
              No active ICP yet. Activate an ICP in{" "}
              <button
                type="button"
                onClick={() => onNavigateTab("icps", "/icps")}
                className="cursor-pointer font-semibold text-brand hover:underline"
              >
                Ideal Customer Profiles
              </button>{" "}
              to preview canonical discovery filters.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {activeIcps.map((icp) => {
                const mapping = mapIcpToProviderFilters(icp);
                return (
                  <div key={icp.id} className="rounded-[12px] border border-default bg-[#faf9fe] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-heading text-[14px] font-medium text-heading">
                        {icp.name}
                      </div>
                      <StatusBadge variant="warning">Pending M04 provider</StatusBadge>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {mapping.supportedFilters.map((f) => (
                        <span
                          key={f.field}
                          className="rounded-full border border-default bg-surface px-2.5 py-0.5 text-[11.5px] text-secondary"
                        >
                          {f.label}: {f.values.slice(0, 3).join(", ")}
                        </span>
                      ))}
                      {mapping.supportedFilters.length === 0 && (
                        <span className="text-[12px] text-muted">No filterable criteria set.</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="rounded-[16px] border border-default bg-surface p-5">
        <div className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">
          Explicitly deferred (not in MVP)
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {OUT_OF_SCOPE_ITEMS.map((item) => (
            <span
              key={item}
              className="rounded-full border border-default bg-[#faf9fe] px-2.5 py-0.5 text-[11.5px] text-secondary"
            >
              {item}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

export default ModuleAvailabilityView;
