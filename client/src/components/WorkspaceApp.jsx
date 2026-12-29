import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { WorkspaceSidebar } from "./workspace/WorkspaceSidebar.jsx";
import { WorkspaceTopbar } from "./workspace/WorkspaceTopbar.jsx";
import { OnboardingFlow } from "./workspace/OnboardingFlow.jsx";
import { BusinessProfileView } from "./workspace/BusinessProfileView.jsx";
import { IcpsView } from "./workspace/IcpsView.jsx";
import { WorkspaceSettingsView } from "./workspace/WorkspaceSettingsView.jsx";
import { MembersView } from "./workspace/MembersView.jsx";
import { InvitationsView } from "./workspace/InvitationsView.jsx";
import { AuditLogView } from "./workspace/AuditLogView.jsx";

const PATH_TO_TAB = {
  "/workspace": "business-profile",
  "/business-profile": "business-profile",
  "/icps": "icps",
  "/settings": "settings",
  "/members": "members",
  "/invitations": "invitations",
  "/audit": "audit",
  "/onboarding": "onboarding",
};

const TAB_TO_PATH = {
  "business-profile": "/business-profile",
  icps: "/icps",
  settings: "/settings",
  members: "/members",
  invitations: "/invitations",
  audit: "/audit",
  onboarding: "/onboarding",
};

export function AcceptInviteView({ token, onNavigate }) {
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const { refresh } = useAuth();

  async function handleAccept() {
    setStatus("loading");
    setError("");
    try {
      const data = await apiRequest("/invitations/accept", {
        method: "POST",
        body: { token },
      });
      await refresh();
      setResult(data.membership);
      setStatus("done");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }

  return (
    <div className="auth-shell font-body">
      <div className="w-full max-w-md border border-default bg-surface p-8">
        <h1 className="font-heading text-[22px] font-semibold text-heading">Accept invitation</h1>
        <p className="mt-1 text-caption text-muted">
          Join the invited Briefberry workspace with your current account.
        </p>
        {error && (
          <div role="alert" className="mt-4 border border-[#f8cbd1] bg-[#fdecef] px-4 py-3 text-caption text-[#9c1f2e]">
            {error}
          </div>
        )}
        {status === "done" && (
          <div className="mt-4 border border-[#bce5cf] bg-[#e8f8f0] px-4 py-3 text-caption text-[#12693e]">
            Invitation accepted! You joined as <strong>{result?.role}</strong>.
          </div>
        )}
        {!token && (
          <div role="alert" className="mt-4 border border-[#f8cbd1] bg-[#fdecef] px-4 py-3 text-caption text-[#9c1f2e]">
            Missing invitation token.
          </div>
        )}
        <div className="mt-5 flex flex-col gap-2.5">
          {status !== "done" && token && (
            <button
              type="button"
              onClick={handleAccept}
              disabled={status === "loading"}
              className="cursor-pointer bg-surface-dark px-5 py-2.5 text-caption font-medium text-on-dark hover:bg-ink-hover disabled:opacity-60"
            >
              {status === "loading" ? "Accepting..." : "Accept invitation"}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate("/business-profile")}
            className="cursor-pointer border border-default bg-surface px-5 py-2.5 text-caption font-medium text-primary hover:border-strong"
          >
            Go to workspace
          </button>
        </div>
      </div>
    </div>
  );
}

export function WorkspaceApp({ pathname = "/workspace", onNavigate }) {
  const { user, organizations, activeOrgId, setActiveOrgId, activeOrganization, logout, refresh } =
    useAuth();

  const tab = PATH_TO_TAB[pathname] || "business-profile";

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Business Profile / Onboarding state
  const [bpBundle, setBpBundle] = useState(null);
  const [bpLoadedForOrgId, setBpLoadedForOrgId] = useState(null);
  const [dismissedOnboardingOrgIds, setDismissedOnboardingOrgIds] = useState({});
  const [activeOnboardingOrgIds, setActiveOnboardingOrgIds] = useState({});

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

  const navigateTo = useCallback(
    (nextTab, explicitPath = null) => {
      const targetPath = explicitPath || TAB_TO_PATH[nextTab] || "/business-profile";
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
    setNotice("");
    setError("");
    setLastInviteUrl("");
  };

  // Load business profile state for active org to decide whether to show first-time onboarding
  useEffect(() => {
    if (!activeOrgId) return;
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

  const handleFinishOnboarding = (targetTab = "icps") => {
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
    setInvitations(data.invitations || []);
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
    if (!activeOrgId) return;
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
      await refresh();
      setActiveOrgId(data.organization.id);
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
      await refresh();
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

  return (
    <div className="flex min-h-screen bg-white font-body text-primary">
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
        onLogout={logout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <WorkspaceTopbar
          activeTab={tab}
          showOnboarding={showOnboarding}
          user={user}
        />

        <main className="main-content flex-1">
        {notice && (
          <div role="status" className="border border-[#bce5cf] bg-[#e8f8f0] px-4 py-3 text-caption text-[#12693e]">
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="border border-[#f8cbd1] bg-[#fdecef] px-4 py-3 text-caption text-[#9c1f2e]">
            {error}
          </div>
        )}

        {(showCreateOrg || organizations.length === 0) && (
          <section className="border border-default bg-surface p-6 font-body">
            <h2 className="font-heading text-[20px] font-semibold text-heading">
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
                className="flex-1 border border-default bg-surface px-3.5 py-2 text-caption"
              />
              <button
                type="submit"
                disabled={creatingOrg}
                className="cursor-pointer whitespace-nowrap bg-surface-dark px-5 py-2 text-caption font-medium text-on-dark hover:bg-ink-hover disabled:opacity-60"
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

        {activeOrganization && !showOnboarding && tab === "business-profile" && (
          <BusinessProfileView key={activeOrgId} organizationId={activeOrgId} role={role} />
        )}

        {activeOrganization && !showOnboarding && tab === "icps" && (
          <IcpsView key={activeOrgId} organizationId={activeOrgId} role={role} />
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
        </main>
      </div>
    </div>
  );
}
