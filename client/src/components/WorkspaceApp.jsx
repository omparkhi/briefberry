import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";

const ROLE_OPTIONS = ["OWNER", "ADMIN", "MANAGER", "MEMBER"];

export function AcceptInviteView({ token, onNavigate }) {
  const { refreshOrganizations } = useAuth();
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  async function handleAccept() {
    setError("");
    setStatus("loading");
    try {
      const data = await apiRequest("/invitations/accept", {
        method: "POST",
        body: { token },
      });
      await refreshOrganizations(data.organization.id);
      setStatus("accepted");
      setTimeout(() => onNavigate("/"), 600);
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="brand">Briefberry</div>
        <h1>Workspace invitation</h1>
        <p className="subtitle">Accept this invitation to join the organization workspace.</p>
        {status === "accepted" && (
          <div className="alert alert-success">Invitation accepted! Redirecting...</div>
        )}
        {error && <div className="alert alert-error">{error}</div>}
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleAccept}
          disabled={status === "loading" || status === "accepted"}
        >
          {status === "loading" ? "Accepting..." : "Accept invitation"}
        </button>
        <div className="auth-links">
          <button type="button" className="link-btn" onClick={() => onNavigate("/")}>
            Go to workspace
          </button>
        </div>
      </div>
    </div>
  );
}

export function WorkspaceApp() {
  const {
    user,
    organizations,
    activeOrganization,
    activeOrgId,
    setActiveOrgId,
    logout,
    refreshOrganizations,
  } = useAuth();

  const [tab, setTab] = useState("settings");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Create workspace state
  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [newOrgName, setNewOrgName] = useState("");
  const [creatingOrg, setCreatingOrg] = useState(false);

  // Settings state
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

  const handleSelectOrg = (id) => {
    setActiveOrgId(id);
    setOrgForm({ name: "", timezone: "UTC", locale: "en" });
    setNotice("");
    setError("");
    setLastInviteUrl("");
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
        if (tab === "members") {
          await loadMembers();
        } else if (tab === "invitations") {
          await loadInvitations();
        } else if (tab === "audit") {
          await loadAuditLogs();
        }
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
    if (!activeOrgId) return;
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

  async function handleRoleChange(membershipId, newRole) {
    setError("");
    setNotice("");
    try {
      await apiRequest(`/organizations/${activeOrgId}/members/${membershipId}`, {
        method: "PATCH",
        body: { role: newRole },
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
      setNotice("Invitation created.");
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
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">Briefberry</div>

        <div className="sidebar-section">
          <div className="sidebar-label">Workspace</div>
          {organizations.length > 0 && (
            <select
              className="org-select"
              value={activeOrgId || ""}
              onChange={(e) => handleSelectOrg(e.target.value)}
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name} ({org.role})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowCreateOrg((v) => !v)}
          >
            + New workspace
          </button>
        </div>

        <nav className="sidebar-nav">
          <button
            type="button"
            className={`nav-item ${tab === "settings" ? "active" : ""}`}
            onClick={() => setTab("settings")}
          >
            Workspace settings
          </button>
          <button
            type="button"
            className={`nav-item ${tab === "members" ? "active" : ""}`}
            onClick={() => setTab("members")}
          >
            Members &amp; roles
          </button>
          {canReadInvites && (
            <button
              type="button"
              className={`nav-item ${tab === "invitations" ? "active" : ""}`}
              onClick={() => setTab("invitations")}
            >
              Invitations
            </button>
          )}
          {canReadAudit && (
            <button
              type="button"
              className={`nav-item ${tab === "audit" ? "active" : ""}`}
              onClick={() => setTab("audit")}
            >
              Audit log
            </button>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-name">{user?.name || user?.email}</div>
            <div className="user-email">{user?.email}</div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-content">
        {notice && <div className="alert alert-success">{notice}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {(showCreateOrg || organizations.length === 0) && (
          <section className="card">
            <h2>Create a workspace</h2>
            <p className="subtitle">
              Workspaces isolate team members, settings, campaigns, and audit logs.
            </p>
            <form onSubmit={handleCreateOrg} className="inline-form">
              <input
                type="text"
                placeholder="Workspace name (e.g., Acme Sales)"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={creatingOrg}>
                {creatingOrg ? "Creating..." : "Create"}
              </button>
            </form>
          </section>
        )}

        {activeOrganization && tab === "settings" && (
          <section className="card">
            <div className="card-header">
              <div>
                <h2>Workspace settings</h2>
                <p className="subtitle">
                  Slug: <code>{activeOrganization.slug}</code> · Your role:{" "}
                  <span className="badge">{role}</span>
                </p>
              </div>
            </div>
            <form onSubmit={handleSaveSettings} className="stack max-w-md">
              <label>
                <span>Workspace name</span>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgForm((f) => ({ ...f, name: e.target.value }))}
                  disabled={!canEditOrg}
                  required
                />
              </label>
              <label>
                <span>Timezone</span>
                <input
                  type="text"
                  value={orgTimezone}
                  onChange={(e) => setOrgForm((f) => ({ ...f, timezone: e.target.value }))}
                  disabled={!canEditOrg}
                />
              </label>
              <label>
                <span>Locale</span>
                <input
                  type="text"
                  value={orgLocale}
                  onChange={(e) => setOrgForm((f) => ({ ...f, locale: e.target.value }))}
                  disabled={!canEditOrg}
                />
              </label>
              {canEditOrg && (
                <button type="submit" className="btn btn-primary" disabled={savingSettings}>
                  {savingSettings ? "Saving..." : "Save changes"}
                </button>
              )}
            </form>
          </section>
        )}

        {activeOrganization && tab === "members" && (
          <section className="card">
            <h2>Members &amp; roles</h2>
            <p className="subtitle">All role and access checks are enforced server-side.</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Role</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div className="strong">{m.user.name || "—"}</div>
                        <div className="muted">{m.user.email}</div>
                      </td>
                      <td>
                        {canManageMembers && m.user.id !== user?.id && (role === "OWNER" || m.role !== "OWNER") ? (
                          <select
                            value={m.role}
                            onChange={(e) => handleRoleChange(m.id, e.target.value)}
                          >
                            {ROLE_OPTIONS.filter((r) => role === "OWNER" || r !== "OWNER").map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="badge">{m.role}</span>
                        )}
                      </td>
                      <td>
                        {canManageMembers && m.user.id !== user?.id && m.role !== "OWNER" ? (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleRemoveMember(m.id)}
                          >
                            Remove
                          </button>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeOrganization && tab === "invitations" && canReadInvites && (
          <section className="card">
            <h2>Invitations</h2>
            <p className="subtitle">Invite teammates with scoped roles and expiring links.</p>
            <form onSubmit={handleCreateInvitation} className="inline-form">
              <input
                type="email"
                placeholder="teammate@company.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
              />
              <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                {(role === "OWNER"
                  ? ["ADMIN", "MANAGER", "MEMBER"]
                  : role === "ADMIN"
                    ? ["ADMIN", "MANAGER", "MEMBER"]
                    : ["MEMBER"]
                ).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-primary">
                Send invite
              </button>
            </form>
            {lastInviteUrl && (
              <div className="alert alert-info">
                <div className="strong">Share this single-use invite link:</div>
                <code className="wrap">{lastInviteUrl}</code>
              </div>
            )}
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invitations.map((inv) => (
                    <tr key={inv.id}>
                      <td>{inv.email}</td>
                      <td>
                        <span className="badge">{inv.role}</span>
                      </td>
                      <td>{inv.status}</td>
                      <td>
                        {canRevokeInvites && inv.status === "PENDING" ? (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleRevokeInvitation(inv.id)}
                          >
                            Revoke
                          </button>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {invitations.length === 0 && (
                    <tr>
                      <td colSpan={4} className="muted">
                        No invitations yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeOrganization && tab === "audit" && canReadAudit && (
          <section className="card">
            <h2>Audit log</h2>
            <p className="subtitle">Security-sensitive events for this workspace.</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Resource</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <code>{log.action}</code>
                      </td>
                      <td>{log.actor?.email || "—"}</td>
                      <td>{log.resourceType}</td>
                      <td className="muted">{new Date(log.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                  {auditLogs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="muted">
                        No audit events recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
