import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  Circle,
  Database,
  DollarSign,
  Inbox,
  Mail,
  Megaphone,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { apiRequest } from "../../lib/api.js";
import { AcquisitionFunnel } from "../dashboard/AcquisitionFunnel.jsx";
import { DetailDrawer } from "../dashboard/DetailDrawer.jsx";
import { EmptyState, LoadingSkeleton } from "../dashboard/EmptyState.jsx";
import { MetricCard } from "../dashboard/MetricCard.jsx";
import { PerformanceChart } from "../dashboard/PerformanceChart.jsx";
import { SectionHeader } from "../dashboard/SectionHeader.jsx";
import { StatusBadge } from "../dashboard/StatusBadge.jsx";

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatTimestamp(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatActionLabel(action) {
  return String(action || "event")
    .replace(/[._]/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function DashboardView({
  organization,
  organizationId,
  role,
  user,
  bpBundle: initialBpBundle,
  canReadInvites,
  canReadAudit,
  insights = [],
  onDataChange,
  onNavigateTab,
  onStartOnboarding,
}) {
  const [bpBundle, setBpBundle] = useState(initialBpBundle || null);
  const [icps, setIcps] = useState([]);
  const [icpTotal, setIcpTotal] = useState(null);
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [range, setRange] = useState("30d");
  const [checklistCollapsed, setChecklistCollapsed] = useState(false);
  const [selectedIcp, setSelectedIcp] = useState(null);

  const canEditWorkspace = role === "OWNER" || role === "ADMIN" || role === "MANAGER";

  const fetchDashboard = useCallback(async () => {
    const nextErrors = [];
    const next = {};

    const tasks = [
      apiRequest("/business-profile", {
        headers: { "X-Organization-Id": organizationId },
      })
        .then((data) => {
          next.bpBundle = data;
        })
        .catch((err) => {
          nextErrors.push(`Business profile: ${err.message}`);
        }),
      apiRequest("/icps?limit=100", {
        headers: { "X-Organization-Id": organizationId },
      })
        .then((data) => {
          const list = data?.items || data?.icps || [];
          next.icps = list;
          next.icpTotal = data?.pagination?.total ?? data?.total ?? list.length;
        })
        .catch((err) => {
          nextErrors.push(`ICPs: ${err.message}`);
        }),
      apiRequest(`/organizations/${organizationId}/members`)
        .then((data) => {
          next.members = data?.members || [];
        })
        .catch((err) => {
          nextErrors.push(`Members: ${err.message}`);
        }),
    ];

    if (canReadInvites) {
      tasks.push(
        apiRequest(`/organizations/${organizationId}/invitations`)
          .then((data) => {
            next.invitations = data?.invitations || [];
          })
          .catch((err) => {
            nextErrors.push(`Invitations: ${err.message}`);
          })
      );
    } else {
      next.invitations = [];
    }

    if (canReadAudit) {
      tasks.push(
        apiRequest(`/organizations/${organizationId}/audit-logs?limit=8`)
          .then((data) => {
            next.auditLogs = data?.items || [];
          })
          .catch((err) => {
            nextErrors.push(`Audit logs: ${err.message}`);
          })
      );
    } else {
      next.auditLogs = [];
    }

    await Promise.all(tasks);
    return { next, nextErrors, updatedAt: new Date().toISOString() };
  }, [organizationId, canReadInvites, canReadAudit]);

  const applyResult = useCallback(
    ({ next, nextErrors, updatedAt }) => {
      if ("bpBundle" in next) setBpBundle(next.bpBundle);
      if ("icps" in next) setIcps(next.icps);
      if ("icpTotal" in next) setIcpTotal(next.icpTotal);
      if ("members" in next) setMembers(next.members);
      if ("invitations" in next) setInvitations(next.invitations);
      if ("auditLogs" in next) setAuditLogs(next.auditLogs);
      setErrors(nextErrors);
      setLastUpdated(updatedAt);
      onDataChange?.({
        bpBundle: next.bpBundle,
        icps: next.icps,
        invitations: next.invitations,
      });
    },
    [onDataChange]
  );

  const handleRefresh = async () => {
    if (!organizationId) return;
    setRefreshing(true);
    const result = await fetchDashboard();
    applyResult(result);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    if (!organizationId) return undefined;
    let active = true;
    fetchDashboard().then((result) => {
      if (!active) return;
      applyResult(result);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [organizationId, fetchDashboard, applyResult]);

  const profile = bpBundle?.profile || null;
  const hasApprovedProfile = Boolean(bpBundle?.hasApprovedContext || profile?.approvedSnapshot);
  const claims = Array.isArray(profile?.claims) ? profile.claims : [];
  const confirmedClaimsCount = claims.filter(
    (c) => c?.userConfirmed === true || c?.sourceType === "USER_CONFIRMED"
  ).length;
  const sourceCount = Array.isArray(profile?.sources) ? profile.sources.length : 0;

  const icpStats = useMemo(() => {
    const active = icps.filter((i) => i.status === "ACTIVE").length;
    const draft = icps.filter((i) => i.status === "DRAFT").length;
    const aiSuggested = icps.filter((i) => i.origin === "AI_SUGGESTED").length;
    return {
      total: icpTotal ?? icps.length,
      active,
      draft,
      aiSuggested,
    };
  }, [icps, icpTotal]);

  const pendingInvites = useMemo(
    () => invitations.filter((inv) => inv.status === "PENDING").length,
    [invitations]
  );

  const setupChecklist = useMemo(
    () => [
      {
        id: "bp",
        label: "Complete business profile",
        done: hasApprovedProfile,
        available: true,
        tab: "business-profile",
        path: "/business-profile",
        note: hasApprovedProfile ? `Approved v${profile?.version ?? 1}` : "Analyze website & approve",
      },
      {
        id: "icp",
        label: "Define ideal customer profile",
        done: icpStats.active > 0,
        available: true,
        tab: "icps",
        path: "/icps",
        note:
          icpStats.active > 0
            ? `${icpStats.active} active ICP${icpStats.active === 1 ? "" : "s"}`
            : "Create or activate an ICP",
      },
      {
        id: "discover",
        label: "Discover first prospects",
        done: false,
        available: false,
        tab: "discover-leads",
        path: "/discover-leads",
        note: "Requires M04 provider",
      },
      {
        id: "qualify",
        label: "Save and qualify leads",
        done: false,
        available: false,
        tab: "saved-leads",
        path: "/saved-leads",
        note: "Requires M04 / M07",
      },
      {
        id: "mailbox",
        label: "Connect authorized mailbox",
        done: false,
        available: false,
        tab: "integrations",
        path: "/integrations",
        note: "Requires Phase B OAuth",
      },
      {
        id: "campaign",
        label: "Create first campaign",
        done: false,
        available: false,
        tab: "campaigns",
        path: "/campaigns",
        note: "Requires M10 outreach",
      },
    ],
    [hasApprovedProfile, profile?.version, icpStats.active]
  );

  const completedChecklist = setupChecklist.filter((s) => s.done).length;
  const firstName = (user?.name || user?.email || "").split(/[\s@]/)[0];

  return (
    <div className="space-y-5 font-body text-primary">
      {/* Section A: Compact Welcome Header */}
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-[16px] border border-default bg-surface p-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
            <span className="font-medium text-heading">{organization?.name || "Workspace"}</span>
            <span>·</span>
            <StatusBadge variant="brand">{role || "MEMBER"}</StatusBadge>
            <span>·</span>
            <span>Updated {lastUpdated ? formatTimestamp(lastUpdated) : "just now"}</span>
          </div>
          <h1 className="mt-1.5 font-heading text-[24px] font-medium tracking-[-0.02em] text-heading">
            {firstName ? `${getTimeGreeting()}, ${firstName}` : "Workspace overview"}
          </h1>
          <p className="mt-0.5 text-[13.5px] text-muted">
            Here&apos;s what&apos;s happening across your customer acquisition workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-[#f4f3f7] p-0.5">
            {["7d", "30d", "90d"].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setRange(opt)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                  range === opt
                    ? "bg-surface text-heading shadow-[0_1px_2px_rgba(32,27,48,0.08)]"
                    : "text-muted hover:text-heading"
                }`}
              >
                {opt.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            aria-label="Refresh dashboard"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-default bg-surface px-3 py-1.5 text-[12.5px] font-medium text-primary transition-colors hover:border-strong disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("discover-leads", "/discover-leads")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-brand px-3.5 py-1.5 text-[12.5px] font-medium text-on-brand transition-colors hover:bg-brand-hover"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            Discover Leads
          </button>

          {canEditWorkspace && (
            <button
              type="button"
              onClick={() => onNavigateTab("icps", "/icps")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-surface-dark px-3.5 py-1.5 text-[12.5px] font-medium text-on-dark transition-colors hover:bg-ink-hover"
            >
              <Plus className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Create ICP
            </button>
          )}
        </div>
      </section>

      {errors.length > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#f8cbd1] bg-[#fdecef] px-4 py-3 text-[13px] text-[#9c1f2e]"
        >
          <div>
            <span className="font-semibold">Some live workspace data failed to load:</span>{" "}
            {errors.join(" · ")}
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="cursor-pointer rounded-lg border border-[#f8cbd1] bg-surface px-2.5 py-1 text-[12px] font-semibold text-[#9c1f2e] hover:bg-[#fdecef]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Section B: Workspace Setup Checklist */}
      <section className="rounded-[16px] border border-default bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-[15.5px] font-medium text-heading">
                Workspace setup checklist
              </h2>
              <StatusBadge variant={completedChecklist >= 2 ? "brand" : "warning"}>
                {completedChecklist} / {setupChecklist.length} completed
              </StatusBadge>
            </div>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Real completion derived from your active organization data.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {canEditWorkspace && !hasApprovedProfile && (
              <button
                type="button"
                onClick={onStartOnboarding}
                className="cursor-pointer rounded-[10px] bg-accent px-3 py-1.5 text-[12px] font-semibold text-on-accent transition-colors hover:bg-accent-hover"
              >
                Continue onboarding
              </button>
            )}
            <button
              type="button"
              onClick={() => setChecklistCollapsed((v) => !v)}
              className="cursor-pointer text-[12px] font-medium text-secondary hover:text-heading"
            >
              {checklistCollapsed ? "Show" : "Collapse"}
            </button>
          </div>
        </div>

        {!checklistCollapsed && (
          <>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-brand-soft">
              <div
                className="h-full rounded-full bg-brand transition-all duration-300"
                style={{ width: `${Math.round((completedChecklist / setupChecklist.length) * 100)}%` }}
              />
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {setupChecklist.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateTab(item.tab, item.path)}
                  className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-default bg-[#faf9fe] px-3.5 py-2.5 text-left transition-colors hover:border-strong hover:bg-surface"
                >
                  {item.done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#12693e]" aria-hidden="true" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#CFC4FA]" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium text-heading">{item.label}</div>
                    <div className="text-[11.5px] text-muted">{item.note}</div>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Live Foundation Strip (real API data) */}
      <section className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4" aria-label="Live workspace status">
        <MetricCard
          label="Business Profile"
          value={loading ? "…" : hasApprovedProfile ? "Approved" : profile ? "Draft" : "Not started"}
          subtext={
            profile
              ? `v${profile.version ?? 1} · ${sourceCount} sources · ${confirmedClaimsCount} confirmed`
              : "No website analysis yet"
          }
          Icon={Building2}
          tooltip="M02 approved company context and verified claims."
          badge={
            hasApprovedProfile ? (
              <StatusBadge variant="success">Live</StatusBadge>
            ) : (
              <StatusBadge variant="warning">Action</StatusBadge>
            )
          }
          onClick={() => onNavigateTab("business-profile", "/business-profile")}
        />
        <MetricCard
          label="Active ICPs"
          value={loading ? "…" : `${icpStats.active} / ${icpStats.total}`}
          subtext={`${icpStats.draft} draft · ${icpStats.aiSuggested} AI-suggested`}
          Icon={Target}
          tooltip="Immutable Ideal Customer Profiles configured in M03."
          badge={<StatusBadge variant="brand">M03</StatusBadge>}
          onClick={() => onNavigateTab("icps", "/icps")}
        />
        <MetricCard
          label="Workspace Members"
          value={loading ? "…" : members.length}
          subtext={
            canReadInvites
              ? `${pendingInvites} pending invitation${pendingInvites === 1 ? "" : "s"}`
              : "Invites restricted by role"
          }
          Icon={Users}
          tooltip="Active organization memberships enforced by server-side RBAC."
          onClick={() => onNavigateTab("members", "/members")}
        />
        <MetricCard
          label="Journey Readiness"
          value={`${completedChecklist} / 6`}
          subtext="Discover → Qualify → Connect → Convert"
          Icon={TrendingUp}
          tooltip="Workspace onboarding progression across implemented and planned stages."
          accent
          onClick={() => onNavigateTab("business-profile", "/business-profile")}
        />
      </section>

      {/* Section C: Acquisition KPI Overview Cards (Honest unavailability when backend missing) */}
      <section className="space-y-2.5" aria-label="Customer acquisition KPIs">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <h2 className="font-heading text-[14px] font-medium text-secondary">
            Acquisition &amp; pipeline KPIs
          </h2>
          <span className="text-[11.5px] text-muted">
            Showing &ldquo;Not available&rdquo; for metrics awaiting M04–M12 provider integrations
          </span>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[
            { label: "Total Leads Discovered", Icon: Search, tag: "M04", tab: "discover-leads", path: "/discover-leads", tip: "Unique normalized leads returned from provider search." },
            { label: "Qualified Leads", Icon: Target, tag: "M07", tab: "buying-signals", path: "/buying-signals", tip: "Leads scoring above threshold under active ICP rules." },
            { label: "Verified Contacts", Icon: Database, tag: "M06", tab: "enrichment", path: "/enrichment", tip: "Contacts with confirmed SMTP verification result." },
            { label: "Active Campaigns", Icon: Megaphone, tag: "M10", tab: "campaigns", path: "/campaigns", tip: "Approved campaigns currently in Running state." },
            { label: "Positive Replies", Icon: MessageSquare, tag: "M11", tab: "inbox", path: "/inbox", tip: "Inbound replies classified as Interested." },
            { label: "Pipeline Value", Icon: DollarSign, tag: "M12", tab: "deals", path: "/deals", tip: "Sum of open deal values in workspace currency." },
          ].map((kpi) => (
            <MetricCard
              key={kpi.label}
              label={kpi.label}
              value="Not available"
              subtext={`Planned · ${kpi.tag}`}
              Icon={kpi.Icon}
              tooltip={kpi.tip}
              unavailable
              onClick={() => onNavigateTab(kpi.tab, kpi.path)}
            />
          ))}
        </div>
      </section>

      {/* Section D: Customer Acquisition Funnel */}
      <section className="rounded-[16px] border border-default bg-surface p-5">
        <SectionHeader
          title="Customer acquisition funnel"
          description="Discover → Qualify → Connect → Convert across your active workspace."
          badge={<StatusBadge variant="neutral">Phase A–C</StatusBadge>}
        />
        <div className="mt-4">
          <AcquisitionFunnel onNavigateTab={onNavigateTab} />
        </div>
      </section>

      {/* Section E + G: Performance Chart & Barry's Insights */}
      <div className="grid gap-5 xl:grid-cols-12">
        <section className="rounded-[16px] border border-default bg-surface p-5 xl:col-span-8">
          <SectionHeader
            title="Acquisition performance"
            description="Track discovery, qualification, outreach, replies, and opportunities over time."
          />
          <div className="mt-4">
            <PerformanceChart series={[]} range={range} onRangeChange={setRange} />
          </div>
        </section>

        <section className="flex flex-col rounded-[16px] border border-default bg-surface p-5 xl:col-span-4">
          <SectionHeader
            title="Barry’s Insights"
            description="Evidence-backed actions from live workspace data."
            badge={
              <StatusBadge variant="brand">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Live
              </StatusBadge>
            }
          />
          <div className="mt-4 flex-1 space-y-2.5">
            {loading ? (
              <LoadingSkeleton rows={4} />
            ) : insights.length === 0 ? (
              <EmptyState
                compact
                Icon={Sparkles}
                title="All caught up"
                description="Your workspace foundation is ready. More insights activate as discovery and campaign data arrive."
              />
            ) : (
              insights.slice(0, 4).map((insight) => (
                <div
                  key={insight.id}
                  className="rounded-[12px] border border-default bg-[#faf9fe] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[13px] font-medium text-heading">{insight.title}</div>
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
                  <p className="mt-1 text-[12px] leading-relaxed text-secondary">
                    {insight.explanation}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                    <span className="truncate">{insight.evidence}</span>
                    {insight.action && (
                      <button
                        type="button"
                        onClick={() => onNavigateTab(insight.action.tab, insight.action.path)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold text-brand hover:underline"
                      >
                        {insight.action.label}
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Section F: Real ICPs + High-Priority Prospects */}
      <div className="grid gap-5 xl:grid-cols-12">
        <section className="rounded-[16px] border border-default bg-surface p-5 xl:col-span-7">
          <SectionHeader
            title="Ideal Customer Profiles"
            description="Click any profile to inspect criteria and provenance in a detail drawer."
            action={
              <button
                type="button"
                onClick={() => onNavigateTab("icps", "/icps")}
                className="cursor-pointer text-[12.5px] font-medium text-brand hover:underline"
              >
                Manage all ICPs →
              </button>
            }
          />
          <div className="mt-4">
            {loading ? (
              <LoadingSkeleton rows={3} />
            ) : icps.length === 0 ? (
              <EmptyState
                compact
                Icon={Target}
                title="No ICPs configured yet"
                description="Generate evidence-backed ICPs from your approved Business Profile or create one manually."
                action={
                  canEditWorkspace && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab("icps", "/icps")}
                      className="cursor-pointer rounded-[10px] bg-brand px-3.5 py-1.5 text-[12.5px] font-medium text-on-brand hover:bg-brand-hover"
                    >
                      Open ICP Builder
                    </button>
                  )
                }
              />
            ) : (
              <div className="overflow-x-auto rounded-[12px] border border-default">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-default bg-[#faf9fe] text-[11px] font-medium uppercase tracking-[0.05em] text-muted">
                      <th className="px-4 py-2.5">Profile</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Origin</th>
                      <th className="px-4 py-2.5">Version</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-default">
                    {icps.slice(0, 5).map((icp) => (
                      <tr
                        key={icp.id}
                        onClick={() => setSelectedIcp(icp)}
                        className="cursor-pointer transition-colors hover:bg-[#faf9fe]"
                      >
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-heading">{icp.name}</div>
                          <div className="truncate text-[11.5px] text-muted">
                            {(icp.industries || []).slice(0, 2).join(", ") || "No industries yet"}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge
                            variant={
                              icp.status === "ACTIVE"
                                ? "success"
                                : icp.status === "DRAFT"
                                  ? "warning"
                                  : "neutral"
                            }
                          >
                            {icp.status}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-2.5 text-[12px] text-secondary">
                          {icp.origin || "MANUAL"}
                        </td>
                        <td className="px-4 py-2.5 tabular-nums text-muted">
                          v{icp.currentVersion ?? 1}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-[16px] border border-default bg-surface p-5 xl:col-span-5">
          <SectionHeader
            title="High-priority prospects"
            description="Scored decision-makers matching your active ICPs."
            badge={<StatusBadge variant="neutral">M04 / M07</StatusBadge>}
          />
          <div className="mt-4">
            <EmptyState
              compact
              Icon={Search}
              title="No prospects discovered yet"
              description="Lead Discovery (M04) and deterministic scoring (M07) are not connected yet. Briefberry never invents contact details or buying signals."
              action={
                <button
                  type="button"
                  onClick={() => onNavigateTab("discover-leads", "/discover-leads")}
                  className="cursor-pointer rounded-[10px] border border-default bg-surface px-3 py-1.5 text-[12px] font-medium text-primary hover:border-strong"
                >
                  View discovery plan
                </button>
              }
            />
          </div>
        </section>
      </div>

      {/* Section H + I: Campaign Performance & Recent Activity */}
      <div className="grid gap-5 xl:grid-cols-12">
        <section className="rounded-[16px] border border-default bg-surface p-5 xl:col-span-7">
          <SectionHeader
            title="Campaign performance"
            description="Summary of outbound campaigns, delivery, replies, and bounce rates."
            action={
              <button
                type="button"
                onClick={() => onNavigateTab("campaigns", "/campaigns")}
                className="cursor-pointer text-[12.5px] font-medium text-brand hover:underline"
              >
                View all campaigns →
              </button>
            }
          />
          <div className="mt-4">
            <EmptyState
              compact
              Icon={Mail}
              title="No campaigns running"
              description="Connect an authorized mailbox and complete compliance checks (Phase B · M10) before launching campaigns or sequences."
            />
          </div>
        </section>

        <section className="rounded-[16px] border border-default bg-surface p-5 xl:col-span-5">
          <SectionHeader
            title="Recent activity"
            description="Chronological workspace audit events."
            action={
              canReadAudit ? (
                <button
                  type="button"
                  onClick={() => onNavigateTab("audit", "/audit")}
                  className="cursor-pointer text-[12.5px] font-medium text-brand hover:underline"
                >
                  Full log →
                </button>
              ) : null
            }
          />
          <div className="mt-3">
            {!canReadAudit ? (
              <p className="rounded-[10px] border border-default bg-[#faf9fe] px-3.5 py-3 text-[12.5px] text-muted">
                Audit logs are restricted to <strong>OWNER</strong> and <strong>ADMIN</strong> roles.
              </p>
            ) : loading ? (
              <LoadingSkeleton rows={4} />
            ) : auditLogs.length === 0 ? (
              <p className="text-[12.5px] text-muted">No recent workspace events recorded yet.</p>
            ) : (
              <ul className="divide-y divide-default">
                {auditLogs.slice(0, 6).map((log) => (
                  <li key={log.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-heading">
                        {formatActionLabel(log.action)}
                      </div>
                      <div className="truncate text-[11.5px] text-muted">
                        {log.actor?.email || log.actorUserId || "System"} · {log.resourceType}
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] tabular-nums text-muted">
                      {formatTimestamp(log.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Section J: Quick Actions */}
      <section className="rounded-[16px] border border-default bg-surface p-5">
        <SectionHeader
          title="Quick actions"
          description="Live shortcuts are active immediately; planned shortcuts display their target phase."
        />
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Create ICP", Icon: Target, tab: "icps", path: "/icps", live: true },
            { label: "Edit Business Profile", Icon: Building2, tab: "business-profile", path: "/business-profile", live: true },
            { label: "Invite team member", Icon: UserPlus, tab: "invitations", path: "/invitations", live: canReadInvites },
            { label: "View integrations", Icon: Bot, tab: "integrations", path: "/integrations", live: true },
            { label: "Discover new leads", Icon: Search, tab: "discover-leads", path: "/discover-leads", live: false },
            { label: "Import CSV", Icon: Upload, tab: "saved-leads", path: "/saved-leads", live: false },
            { label: "Create campaign", Icon: Megaphone, tab: "campaigns", path: "/campaigns", live: false },
            { label: "Review inbox", Icon: Inbox, tab: "inbox", path: "/inbox", live: false },
          ].map((act) => {
            const Icon = act.Icon;
            return (
              <button
                key={act.label}
                type="button"
                onClick={() => onNavigateTab(act.tab, act.path)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-[12px] border px-3.5 py-2.5 text-left text-[13px] transition-colors ${
                  act.live
                    ? "border-default bg-surface font-medium text-heading hover:border-strong hover:bg-[#faf9fe]"
                    : "border-dashed border-default bg-[#faf9fe] text-muted hover:border-strong"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${act.live ? "text-brand" : "text-muted"}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{act.label}</span>
                </span>
                {act.live ? (
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                ) : (
                  <span className="shrink-0 text-[10.5px] font-medium">Soon</span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ICP Detail Side Drawer */}
      <DetailDrawer
        open={Boolean(selectedIcp)}
        onClose={() => setSelectedIcp(null)}
        title={selectedIcp?.name || "ICP Details"}
        subtitle={
          selectedIcp
            ? `Version v${selectedIcp.currentVersion ?? 1} · Origin: ${selectedIcp.origin || "MANUAL"}`
            : null
        }
        footer={
          selectedIcp && (
            <button
              type="button"
              onClick={() => {
                setSelectedIcp(null);
                onNavigateTab("icps", "/icps");
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-brand px-4 py-2 text-[12.5px] font-medium text-on-brand hover:bg-brand-hover"
            >
              Open in ICP Builder
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )
        }
      >
        {selectedIcp && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge
                variant={
                  selectedIcp.status === "ACTIVE"
                    ? "success"
                    : selectedIcp.status === "DRAFT"
                      ? "warning"
                      : "neutral"
                }
              >
                {selectedIcp.status}
              </StatusBadge>
              <StatusBadge variant="brand">{selectedIcp.origin || "MANUAL"}</StatusBadge>
            </div>

            {selectedIcp.description && (
              <p className="text-[13px] leading-relaxed text-secondary">
                {selectedIcp.description}
              </p>
            )}

            {[
              ["Industries", selectedIcp.industries],
              ["Geographies", selectedIcp.geographies],
              ["Company sizes", selectedIcp.companySizes],
              ["Job titles", selectedIcp.jobTitles],
              ["Departments", selectedIcp.departments],
              ["Seniorities", selectedIcp.seniorities],
              ["Buying signals", selectedIcp.signals],
              ["Exclusions", selectedIcp.exclusions],
            ].map(([label, values]) => {
              const list = Array.isArray(values) ? values : [];
              if (list.length === 0) return null;
              return (
                <div key={label}>
                  <div className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted">
                    {label}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {list.map((val) => (
                      <span
                        key={val}
                        className="rounded-full border border-default bg-[#faf9fe] px-2.5 py-0.5 text-[12px] text-secondary"
                      >
                        {val}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}

export default DashboardView;
