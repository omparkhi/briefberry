import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  PATH_TO_TAB,
  TAB_TO_PATH,
  getNavItemById,
} from "../lib/workspaceModules.js";
import { WorkspaceSidebar } from "./workspace/WorkspaceSidebar.jsx";
import { WorkspaceTopbar } from "./workspace/WorkspaceTopbar.jsx";
import { DashboardView } from "./workspace/DashboardView.jsx";
import { OnboardingFlow } from "./workspace/OnboardingFlow.jsx";
import { BusinessProfileView } from "./workspace/BusinessProfileView.jsx";
import { IcpsView } from "./workspace/IcpsView.jsx";
import { WorkspaceSettingsView } from "./workspace/WorkspaceSettingsView.jsx";
import { MembersView } from "./workspace/MembersView.jsx";
import { InvitationsView } from "./workspace/InvitationsView.jsx";
import { AuditLogView } from "./workspace/AuditLogView.jsx";
import { IntegrationsView } from "./dashboard/IntegrationsView.jsx";
import { ModuleAvailabilityView } from "./dashboard/ModuleAvailabilityView.jsx";
import { AccountProfileView, HelpSupportView } from "./dashboard/HelpSupportView.jsx";
import { GlobalSearchModal } from "./dashboard/GlobalSearchModal.jsx";
import { AskBarryDrawer } from "./dashboard/AskBarryDrawer.jsx";

export function AcceptInviteView({ token, onNavigate }) {
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const { refreshOrganizations } = useAuth();

  async function handleAccept() {
    setStatus("loading");
    setError("");
    try {
      const data = await apiRequest("/invitations/accept", {
        method: "POST",
        body: { token },
      });
      await refreshOrganizations(data?.membership?.organizationId || null);
      setResult(data.membership);
      setStatus("done");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }

  return (
    <div className="auth-shell font-body">
      <div className="w-full max-w-md rounded-[16px] border border-default bg-surface p-8">
        <h1 className="font-heading text-[22px] font-medium text-heading">Accept invitation</h1>
        <p className="mt-1 text-caption text-muted">
          Join the invited Briefberry workspace with your current account.
        </p>
        {error && (
          <div role="alert" className="mt-4 rounded-[10px] border border-[#f8cbd1] bg-[#fdecef] px-4 py-3 text-caption text-[#9c1f2e]">
            {error}
          </div>
        )}
        {status === "done" && (
          <div className="mt-4 rounded-[10px] border border-[#bce5cf] bg-[#e8f8f0] px-4 py-3 text-caption text-[#12693e]">
            Invitation accepted! You joined as <strong>{result?.role}</strong>.
          </div>
        )}
        {!token && (
          <div role="alert" className="mt-4 rounded-[10px] border border-[#f8cbd1] bg-[#fdecef] px-4 py-3 text-caption text-[#9c1f2e]">
            Missing invitation token.
          </div>
        )}
        <div className="mt-5 flex flex-col gap-2.5">
          {status !== "done" && token && (
            <button
              type="button"
              onClick={handleAccept}
              disabled={status === "loading"}
              className="cursor-pointer rounded-[10px] bg-surface-dark px-5 py-2.5 text-caption font-medium text-on-dark hover:bg-ink-hover disabled:opacity-60"
            >
              {status === "loading" ? "Accepting..." : "Accept invitation"}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate("/dashboard")}
            className="cursor-pointer rounded-[10px] border border-default bg-surface px-5 py-2.5 text-caption font-medium text-primary hover:border-strong"
          >
            Go to workspace
          </button>
        </div>
      </div>
    </div>
  );
}

function buildBarryInsights({ bpBundle, icps = [], pendingInvites = 0, canReadInvites = false }) {
  const list = [];
  const profile = bpBundle?.profile || null;
  const hasApproved = Boolean(bpBundle?.hasApprovedContext || profile?.approvedSnapshot);
  const claims = Array.isArray(profile?.claims) ? profile.claims : [];
  const unconfirmed = claims.filter(
    (c) => c?.userConfirmed !== true && c?.sourceType !== "USER_CONFIRMED"
  ).length;
  const activeIcps = icps.filter((i) => i.status === "ACTIVE").length;
  const draftIcps = icps.filter((i) => i.status === "DRAFT").length;

  if (!profile) {
    list.push({
      id: "ins-bp-missing",
      priority: "Action",
      title: "Analyze your business website",
      explanation:
        "Complete your Business Profile so Briefberry has verified context for ICP generation and future outreach personalization.",
      evidence: "No BusinessProfile record found for this workspace.",
      action: { label: "Start setup", tab: "business-profile", path: "/business-profile" },
    });
  } else if (!hasApproved) {
    list.push({
      id: "ins-bp-draft",
      priority: "High",
      title: "Approve your Business Profile snapshot",
      explanation:
        "Your profile is currently a draft. Approving creates the immutable context snapshot required for evidence-backed ICP suggestions.",
      evidence: `Draft v${profile.version ?? 1} · ${claims.length} extracted claims.`,
      action: { label: "Review & approve", tab: "business-profile", path: "/business-profile" },
    });
  } else if (unconfirmed > 0) {
    list.push({
      id: "ins-claims-review",
      priority: "Medium",
      title: `Confirm ${unconfirmed} extracted claim${unconfirmed === 1 ? "" : "s"}`,
      explanation:
        "AI-extracted claims remain marked INFERRED or SOURCE until explicitly confirmed by an authorized team member.",
      evidence: `${unconfirmed} of ${claims.length} claims awaiting review.`,
      action: { label: "Review claims", tab: "business-profile", path: "/business-profile" },
    });
  }

  if (hasApproved && activeIcps === 0) {
    list.push({
      id: "ins-icp-activate",
      priority: "High",
      title: draftIcps > 0 ? "Activate a draft ICP" : "Create your first ICP",
      explanation:
        draftIcps > 0
          ? `You have ${draftIcps} draft ICP${draftIcps === 1 ? "" : "s"} ready to review and activate for future lead discovery.`
          : "Generate 3–5 evidence-backed ICP suggestions from your approved Business Profile.",
      evidence: `${activeIcps} active · ${draftIcps} draft ICPs.`,
      action: { label: "Open ICPs", tab: "icps", path: "/icps" },
    });
  }

  if (canReadInvites && pendingInvites > 0) {
    list.push({
      id: "ins-invites",
      priority: "Low",
      title: `${pendingInvites} pending team invitation${pendingInvites === 1 ? "" : "s"}`,
      explanation:
        "Verify pending invite links remain valid and revoke any unused single-use tokens.",
      evidence: `${pendingInvites} invitation${pendingInvites === 1 ? "" : "s"} in PENDING state.`,
      action: { label: "Manage invites", tab: "invitations", path: "/invitations" },
    });
  }

  return list;
}

export function WorkspaceApp({ pathname = "/dashboard", onNavigate }) {
  const {
    user,
    organizations,
    activeOrgId,
    setActiveOrgId,
    activeOrganization,
    logout,
    refreshOrganizations,
  } = useAuth();

  const tab = PATH_TO_TAB[pathname] || "dashboard";

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Shared live workspace state (cleared on org switch for tenant isolation)
  const [bpBundle, setBpBundle] = useState(null);
  const [bpLoadedForOrgId, setBpLoadedForOrgId] = useState(null);
  const [cachedIcps, setCachedIcps] = useState([]);
  const [cachedInvitations, setCachedInvitations] = useState([]);

  const [dismissedOnboardingOrgIds, setDismissedOnboardingOrgIds] = useState({});
  const [activeOnboardingOrgIds, setActiveOnboardingOrgIds] = useState({});

  // Global overlays
  const [searchOpen, setSearchOpen] = useState(false);
  const [barryOpen, setBarryOpen] = useState(false);

  // Create organization form
  const [newOrgName, setNewOrgName] = useState("");
  const [creatingOrg, setCreatingOrg] = useState(false);
  const [showCreateOrg, setShowCreateOrg] = useState(false);

  // Settings form
  const [orgForm, setOrgForm] = useState({ name: "", timezone: "UTC", locale: "en" });
  const orgName = orgForm.name || activeOrganization?.name || "";
  const orgTimezone = orgForm.timezone || activeOrganization?.timezone || "UTC";
  const orgLocale = orgForm.locale || activeOrganization?.locale || "en";
  const [savingSettings, setSavingSettings] = useState(false);

  // Members, invitations, audit logs
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("MEMBER");
  const [lastInviteUrl, setLastInviteUrl] = useState("");

  const role = activeOrganization?.role;
  const canEditOrg = role === "OWNER" || role === "ADMIN";
  const canManageMembers = role === "OWNER" || role === "ADMIN";
  const canReadInvites = role === "OWNER" || role === "ADMIN" || role === "MANAGER";
  const canRevokeInvites = role === "OWNER" || role === "ADMIN";
  const canReadAudit = role === "OWNER" || role === "ADMIN";
  const canManageBilling = role === "OWNER" || role === "ADMIN";

  const roleAccess = useMemo(
    () => ({ canReadInvites, canReadAudit, canManageBilling }),
    [canReadInvites, canReadAudit, canManageBilling]
  );

  // Global Cmd+K / Ctrl+K shortcut for authorized search
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navigateTo = useCallback(
    (nextTab, explicitPath = null) => {
      const targetPath = explicitPath || TAB_TO_PATH[nextTab] || "/dashboard";
      if (onNavigate) {
        onNavigate(targetPath);
      } else {
        window.history.pushState({}, "", targetPath);
      }
    },
    [onNavigate]
  );

  const handleSelectOrg = (id) => {
    setActiveOrgId(id);
    setOrgForm({ name: "", timezone: "UTC", locale: "en" });
    setBpBundle(null);
    setBpLoadedForOrgId(null);
    setCachedIcps([]);
    setCachedInvitations([]);
    setMembers([]);
    setInvitations([]);
    setAuditLogs([]);
    setNotice("");
    setError("");
    setLastInviteUrl("");
  };

  // Load business profile + ICP summary for active org
  useEffect(() => {
    if (!activeOrgId) return undefined;
    let active = true;
    apiRequest("/business-profile", {
      headers: { "X-Organization-Id": activeOrgId },
    })
      .then((data) => {
        if (!active) return;
        setBpBundle(data);
        setBpLoadedForOrgId(activeOrgId);
        if (!data?.hasApprovedContext) {
          setActiveOnboardingOrgIds((prev) => ({ ...prev, [activeOrgId]: true }));
        }
      })
      .catch(() => {
        if (!active) return;
        setBpBundle(null);
        setBpLoadedForOrgId(activeOrgId);
      });

    apiRequest("/icps?limit=100", {
      headers: { "X-Organization-Id": activeOrgId },
    })
      .then((data) => {
        if (!active) return;
        setCachedIcps(data?.items || data?.icps || []);
      })
      .catch(() => {
        if (!active) return;
        setCachedIcps([]);
      });

    return () => {
      active = false;
    };
  }, [activeOrgId]);

  const showOnboarding =
    tab === "onboarding" ||
    (Boolean(activeOrgId) &&
      bpLoadedForOrgId === activeOrgId &&
      (role === "OWNER" || role === "ADMIN" || role === "MANAGER") &&
      (!bpBundle?.hasApprovedContext || Boolean(activeOnboardingOrgIds[activeOrgId])) &&
      !dismissedOnboardingOrgIds[activeOrgId]);

  const handleFinishOnboarding = (targetTab = "dashboard") => {
    if (activeOrgId) {
      setDismissedOnboardingOrgIds((prev) => ({ ...prev, [activeOrgId]: true }));
      setActiveOnboardingOrgIds((prev) => {
        const next = { ...prev };
        delete next[activeOrgId];
        return next;
      });
    }
    navigateTo(targetTab);
  };

  const handleNavigateTab = (nextTab, path) => {
    if (activeOrgId) {
      setDismissedOnboardingOrgIds((prev) => ({ ...prev, [activeOrgId]: true }));
      setActiveOnboardingOrgIds((prev) => {
        const next = { ...prev };
        delete next[activeOrgId];
        return next;
      });
    }
    setNotice("");
    setError("");
    navigateTo(nextTab, path);
  };

  const handleDashboardData = useCallback(({ bpBundle: nextBp, icps: nextIcps, invitations: nextInv }) => {
    if (nextBp) setBpBundle(nextBp);
    if (Array.isArray(nextIcps)) setCachedIcps(nextIcps);
    if (Array.isArray(nextInv)) setCachedInvitations(nextInv);
  }, []);

  const loadMembers = useCallback(async () => {
    if (!activeOrgId) return;
    const data = await apiRequest(`/organizations/${activeOrgId}/members`);
    setMembers(data.members || []);
  }, [activeOrgId]);

  const loadInvitations = useCallback(async () => {
    if (!activeOrgId || !canReadInvites) {
      setInvitations([]);
      return;
    }
    const data = await apiRequest(`/organizations/${activeOrgId}/invitations`);
    const items = data.invitations || [];
    setInvitations(items);
    setCachedInvitations(items);
  }, [activeOrgId, canReadInvites]);

  const loadAuditLogs = useCallback(async () => {
    if (!activeOrgId || !canReadAudit) {
      setAuditLogs([]);
      return;
    }
    const data = await apiRequest(`/organizations/${activeOrgId}/audit-logs?limit=30`);
    setAuditLogs(data.items || []);
  }, [activeOrgId, canReadAudit]);

  useEffect(() => {
    if (!activeOrgId) return undefined;
    let active = true;
    const load = async () => {
      try {
        if (tab === "members") await loadMembers();
        else if (tab === "invitations") await loadInvitations();
        else if (tab === "audit") await loadAuditLogs();
      } catch (err) {
        if (active) setError(err.message);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [activeOrgId, tab, loadMembers, loadInvitations, loadAuditLogs]);

  async function handleCreateOrg(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (newOrgName.trim().length < 2) {
      setError("Workspace name must be at least 2 characters.");
      return;
    }
    setCreatingOrg(true);
    try {
      const data = await apiRequest("/organizations", {
        method: "POST",
        body: { name: newOrgName.trim() },
      });
      await refreshOrganizations(data.organization.id);
      setNewOrgName("");
      setShowCreateOrg(false);
      setNotice(`Workspace "${data.organization.name}" created.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingOrg(false);
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setSavingSettings(true);
    try {
      await apiRequest(`/organizations/${activeOrgId}`, {
        method: "PATCH",
        body: {
          name: orgName.trim(),
          timezone: orgTimezone.trim(),
          locale: orgLocale.trim(),
        },
      });
      await refreshOrganizations(activeOrgId);
      setNotice("Workspace settings saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleRoleChange(membershipId, nextRole) {
    setError("");
    setNotice("");
    try {
      await apiRequest(`/organizations/${activeOrgId}/members/${membershipId}`, {
        method: "PATCH",
        body: { role: nextRole },
      });
      await loadMembers();
      setNotice("Member role updated.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRemoveMember(membershipId) {
    setError("");
    setNotice("");
    try {
      await apiRequest(`/organizations/${activeOrgId}/members/${membershipId}`, {
        method: "DELETE",
      });
      await loadMembers();
      setNotice("Member removed.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateInvitation(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLastInviteUrl("");
    try {
      const data = await apiRequest(`/organizations/${activeOrgId}/invitations`, {
        method: "POST",
        body: { email: inviteEmail.trim(), role: inviteRole },
      });
      setInviteEmail("");
      setLastInviteUrl(data.inviteUrl);
      await loadInvitations();
      setNotice(`Invitation created for ${data.invitation.email}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRevokeInvitation(invitationId) {
    setError("");
    setNotice("");
    try {
      await apiRequest(
        `/organizations/${activeOrgId}/invitations/${invitationId}/revoke`,
        { method: "POST" }
      );
      await loadInvitations();
      setNotice("Invitation revoked.");
    } catch (err) {
      setError(err.message);
    }
  }

  const pendingInvitesCount = useMemo(
    () => cachedInvitations.filter((inv) => inv.status === "PENDING").length,
    [cachedInvitations]
  );

  const barryInsights = useMemo(
    () =>
      buildBarryInsights({
        bpBundle,
        icps: cachedIcps,
        pendingInvites: pendingInvitesCount,
        canReadInvites,
      }),
    [bpBundle, cachedIcps, pendingInvitesCount, canReadInvites]
  );

  const activeModule = getNavItemById(tab);

  return (
    <div className="flex min-h-screen bg-[#F8F9FC] font-body text-primary">
      <WorkspaceSidebar
        organizations={organizations}
        activeOrgId={activeOrgId}
        onSelectOrg={handleSelectOrg}
        onToggleCreateOrg={() => setShowCreateOrg((v) => !v)}
        activeTab={tab}
        showOnboarding={showOnboarding}
        onNavigateTab={handleNavigateTab}
        canReadInvites={canReadInvites}
        canReadAudit={canReadAudit}
        canManageBilling={canManageBilling}
        user={user}
        onLogout={logout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <WorkspaceTopbar
          activeTab={tab}
          showOnboarding={showOnboarding}
          user={user}
          organization={activeOrganization}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenBarry={() => setBarryOpen(true)}
          onNavigateTab={handleNavigateTab}
          onLogout={logout}
        />

        <main className="main-content flex-1">
          {notice && (
            <div role="status" className="rounded-[12px] border border-[#bce5cf] bg-[#e8f8f0] px-4 py-3 text-caption text-[#12693e]">
              {notice}
            </div>
          )}
          {error && (
            <div role="alert" className="rounded-[12px] border border-[#f8cbd1] bg-[#fdecef] px-4 py-3 text-caption text-[#9c1f2e]">
              {error}
            </div>
          )}

          {(showCreateOrg || organizations.length === 0) && (
            <section className="rounded-[16px] border border-default bg-surface p-6 font-body">
              <h2 className="font-heading text-[20px] font-medium text-heading">
                Create a workspace
              </h2>
              <p className="mt-1 text-caption text-muted">
                Workspaces isolate team members, settings, campaigns, and audit logs.
              </p>
              <form onSubmit={handleCreateOrg} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  placeholder="Workspace name (e.g., Acme Sales)"
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                  required
                  className="flex-1 rounded-[10px] border border-default bg-surface px-3.5 py-2 text-caption"
                />
                <button
                  type="submit"
                  disabled={creatingOrg}
                  className="cursor-pointer whitespace-nowrap rounded-[10px] bg-surface-dark px-5 py-2 text-caption font-medium text-on-dark hover:bg-ink-hover disabled:opacity-60"
                >
                  {creatingOrg ? "Creating..." : "Create"}
                </button>
              </form>
            </section>
          )}

          {activeOrganization && showOnboarding && bpLoadedForOrgId === activeOrgId && (
            <OnboardingFlow
              key={`onb-${activeOrgId}`}
              organization={activeOrganization}
              organizationId={activeOrgId}
              user={user}
              role={role}
              initialBundle={bpBundle}
              onBundleChange={setBpBundle}
              onFinishToWorkspace={handleFinishOnboarding}
            />
          )}

          {activeOrganization && !showOnboarding && tab === "dashboard" && (
            <DashboardView
              key={`dash-${activeOrgId}`}
              organization={activeOrganization}
              organizationId={activeOrgId}
              role={role}
              user={user}
              bpBundle={bpBundle}
              canReadInvites={canReadInvites}
              canReadAudit={canReadAudit}
              insights={barryInsights}
              onDataChange={handleDashboardData}
              onNavigateTab={handleNavigateTab}
              onStartOnboarding={() => {
                if (activeOrgId) {
                  setDismissedOnboardingOrgIds((prev) => {
                    const next = { ...prev };
                    delete next[activeOrgId];
                    return next;
                  });
                  setActiveOnboardingOrgIds((prev) => ({ ...prev, [activeOrgId]: true }));
                }
                navigateTo("onboarding", "/onboarding");
              }}
            />
          )}

          {activeOrganization && !showOnboarding && tab === "business-profile" && (
            <BusinessProfileView key={activeOrgId} organizationId={activeOrgId} role={role} />
          )}

          {activeOrganization && !showOnboarding && tab === "icps" && (
            <IcpsView key={activeOrgId} organizationId={activeOrgId} role={role} />
          )}

          {activeOrganization && !showOnboarding && tab === "integrations" && (
            <IntegrationsView role={role} />
          )}

          {activeOrganization && !showOnboarding && tab === "settings" && (
            <WorkspaceSettingsView
              organization={activeOrganization}
              role={role}
              canEditOrg={canEditOrg}
              orgName={orgName}
              orgTimezone={orgTimezone}
              orgLocale={orgLocale}
              onChangeField={(field, value) => setOrgForm((f) => ({ ...f, [field]: value }))}
              onSave={handleSaveSettings}
              saving={savingSettings}
            />
          )}

          {activeOrganization && !showOnboarding && tab === "members" && (
            <MembersView
              members={members}
              currentUserId={user?.id}
              role={role}
              canManageMembers={canManageMembers}
              onRoleChange={handleRoleChange}
              onRemoveMember={handleRemoveMember}
            />
          )}

          {activeOrganization && !showOnboarding && tab === "invitations" && canReadInvites && (
            <InvitationsView
              role={role}
              inviteEmail={inviteEmail}
              inviteRole={inviteRole}
              onChangeEmail={setInviteEmail}
              onChangeRole={setInviteRole}
              onCreateInvitation={handleCreateInvitation}
              lastInviteUrl={lastInviteUrl}
              invitations={invitations}
              canRevokeInvites={canRevokeInvites}
              onRevokeInvitation={handleRevokeInvitation}
            />
          )}

          {activeOrganization && !showOnboarding && tab === "audit" && canReadAudit && (
            <AuditLogView auditLogs={auditLogs} />
          )}

          {activeOrganization && !showOnboarding && tab === "help" && (
            <HelpSupportView onNavigateTab={handleNavigateTab} />
          )}

          {activeOrganization && !showOnboarding && tab === "profile" && (
            <AccountProfileView
              user={user}
              organizations={organizations}
              activeOrgId={activeOrgId}
            />
          )}

          {activeOrganization &&
            !showOnboarding &&
            activeModule &&
            !activeModule.available && (
              <ModuleAvailabilityView
                moduleItem={activeModule}
                icps={cachedIcps}
                onNavigateTab={handleNavigateTab}
              />
            )}
        </main>
      </div>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        icps={cachedIcps}
        profile={bpBundle?.profile || null}
        roleAccess={roleAccess}
        onNavigateTab={handleNavigateTab}
      />

      <AskBarryDrawer
        open={barryOpen}
        onClose={() => setBarryOpen(false)}
        insights={barryInsights}
        organizationName={activeOrganization?.name || ""}
        onNavigateTab={handleNavigateTab}
      />
    </div>
  );
}
