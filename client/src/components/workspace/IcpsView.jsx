import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api.js";
import { mapIcpToProviderFilters } from "../../lib/icpProviderMapping.js";

const STATUS_BADGE = {
  DRAFT: "bg-brand-soft text-brand-strong",
  ACTIVE: "bg-[#e8f8f0] text-[#12693e]",
  ARCHIVED: "bg-[#f4f3f7] text-muted",
};

const ORIGIN_BADGE = {
  MANUAL: "bg-[#f4f3f7] text-heading",
  AI_SUGGESTED: "bg-[#fff6e5] text-[#9a6300]",
};

const EVIDENCE_BADGE = {
  SOURCE: "bg-[#e8f8f0] text-[#12693e]",
  USER_CONFIRMED: "bg-[#e6f0ff] text-[#1b4f9c]",
  INFERRED: "bg-brand-soft text-brand-strong",
  UNKNOWN: "bg-[#f4f3f7] text-muted",
};

const CONFIDENCE_BADGE = {
  HIGH: "bg-[#e8f8f0] text-[#12693e]",
  MEDIUM: "bg-[#fff6e5] text-[#9a6300]",
  LOW: "bg-[#fdecef] text-[#9c1f2e]",
};

const EMPTY_FORM = {
  name: "",
  description: "",
  industries: "",
  geographies: "",
  companySizes: "",
  jobTitles: "",
  departments: "",
  seniorities: "",
  keywords: "",
  exclusions: "",
  signals: "",
  changeNote: "",
};

function linesToArray(text) {
  return String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function arrayToLines(val) {
  return Array.isArray(val) ? val.join("\n") : "";
}

function icpToForm(icp) {
  if (!icp) return { ...EMPTY_FORM };
  return {
    name: icp.name || "",
    description: icp.description || "",
    industries: arrayToLines(icp.industries),
    geographies: arrayToLines(icp.geographies),
    companySizes: arrayToLines(icp.companySizes),
    jobTitles: arrayToLines(icp.jobTitles),
    departments: arrayToLines(icp.departments),
    seniorities: arrayToLines(icp.seniorities),
    keywords: arrayToLines(icp.keywords),
    exclusions: arrayToLines(icp.exclusions),
    signals: arrayToLines(icp.signals),
    changeNote: "",
  };
}

function formToPayload(form, { includeChangeNote = false } = {}) {
  const payload = {
    name: form.name.trim(),
    description: form.description.trim() || null,
    industries: linesToArray(form.industries),
    geographies: linesToArray(form.geographies),
    companySizes: linesToArray(form.companySizes),
    jobTitles: linesToArray(form.jobTitles),
    departments: linesToArray(form.departments),
    seniorities: linesToArray(form.seniorities),
    keywords: linesToArray(form.keywords),
    exclusions: linesToArray(form.exclusions),
    signals: linesToArray(form.signals),
  };
  if (includeChangeNote && form.changeNote.trim()) {
    payload.changeNote = form.changeNote.trim();
  }
  return payload;
}

export function IcpsView({ organizationId, role }) {
  const canCreateEdit = role === "OWNER" || role === "ADMIN" || role === "MANAGER";
  const canActivateArchive = role === "OWNER" || role === "ADMIN";

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [icps, setIcps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [suggesting, setSuggesting] = useState(false);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({ ...EMPTY_FORM });
  const [creating, setCreating] = useState(false);

  const [selectedId, setSelectedId] = useState(null);
  const [selectedIcp, setSelectedIcp] = useState(null);
  const [detailTab, setDetailTab] = useState("editor"); // editor | history | mapping
  const [editorForm, setEditorForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);

  const [versions, setVersions] = useState([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [inspectedVersion, setInspectedVersion] = useState(null);

  const [confirmActivate, setConfirmActivate] = useState(null); // { versionId, version }
  const [activating, setActivating] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const headers = { "X-Organization-Id": organizationId };

  const loadList = useCallback(async () => {
    const query = statusFilter === "ALL" ? "" : `?status=${encodeURIComponent(statusFilter)}`;
    const data = await apiRequest(`/icps${query}`, {
      headers: { "X-Organization-Id": organizationId },
    });
    setIcps(data.items || []);
    return data.items || [];
  }, [organizationId, statusFilter]);

  const loadIcpDetail = useCallback(
    async (id) => {
      const data = await apiRequest(`/icps/${id}`, {
        headers: { "X-Organization-Id": organizationId },
      });
      setSelectedIcp(data.icp);
      setEditorForm(icpToForm(data.icp));
      return data.icp;
    },
    [organizationId]
  );

  const loadVersions = useCallback(
    async (id) => {
      setLoadingVersions(true);
      try {
        const data = await apiRequest(`/icps/${id}/versions?page=1&limit=50`, {
          headers: { "X-Organization-Id": organizationId },
        });
        setVersions(data.items || []);
        return data.items || [];
      } finally {
        setLoadingVersions(false);
      }
    },
    [organizationId]
  );

  useEffect(() => {
    if (!organizationId) return;
    let active = true;
    const query = statusFilter === "ALL" ? "" : `?status=${encodeURIComponent(statusFilter)}`;
    apiRequest(`/icps${query}`, {
      headers: { "X-Organization-Id": organizationId },
    })
      .then((data) => {
        if (active) {
          setIcps(data.items || []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [organizationId, statusFilter]);

  async function handleOpenIcp(id, { preserveNotice = false } = {}) {
    setError("");
    if (!preserveNotice) setNotice("");
    setSelectedId(id);
    setDetailTab("editor");
    setInspectedVersion(null);
    setConfirmActivate(null);
    setConfirmArchive(false);
    try {
      await Promise.all([loadIcpDetail(id), loadVersions(id)]);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateManual(e) {
    e.preventDefault();
    if (!createForm.name.trim()) {
      setError("ICP name is required.");
      return;
    }
    setError("");
    setNotice("");
    setCreating(true);
    try {
      const data = await apiRequest("/icps", {
        method: "POST",
        headers,
        body: formToPayload(createForm, { includeChangeNote: true }),
      });
      setCreateForm({ ...EMPTY_FORM });
      setShowCreateForm(false);
      await loadList();
      setNotice(`Created ICP "${data.icp.name}" (DRAFT · v${data.icp.currentVersion}).`);
      await handleOpenIcp(data.icp.id, { preserveNotice: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleGenerateSuggestions() {
    if (suggesting) return;
    setError("");
    setNotice("");
    setSuggesting(true);
    try {
      const data = await apiRequest("/icps/suggest", {
        method: "POST",
        headers,
        body: { maxSuggestions: 4 },
      });
      await loadList();
      const createdCount = data.created?.length ?? 0;
      const skippedCount = data.skippedDuplicates?.length ?? 0;
      const aiLabel = data.aiMeta?.model
        ? ` via ${data.aiMeta.provider} (${data.aiMeta.model}, ${data.aiMeta.promptVersion})`
        : "";
      setNotice(
        `Generated ${createdCount} draft ICP suggestion(s)${aiLabel}${
          skippedCount > 0 ? ` · ${skippedCount} duplicate(s) skipped` : ""
        }. Review and activate explicitly.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSuggesting(false);
    }
  }

  async function handleSaveVersion(e) {
    e.preventDefault();
    if (!selectedIcp || !editorForm.name.trim()) {
      setError("ICP name is required.");
      return;
    }
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const data = await apiRequest(`/icps/${selectedIcp.id}`, {
        method: "PUT",
        headers,
        body: formToPayload(editorForm, { includeChangeNote: true }),
      });
      setSelectedIcp(data.icp);
      setEditorForm(icpToForm(data.icp));
      await Promise.all([loadList(), loadVersions(selectedIcp.id)]);
      setNotice(
        data.unchanged
          ? "No changes detected — no new version created."
          : `Saved new immutable version v${data.icp.currentVersion}.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmActivate() {
    if (!selectedIcp || !confirmActivate) return;
    setError("");
    setNotice("");
    setActivating(true);
    try {
      const data = await apiRequest(`/icps/${selectedIcp.id}/activate`, {
        method: "POST",
        headers,
        body: { versionId: confirmActivate.versionId },
      });
      setSelectedIcp(data.icp);
      setConfirmActivate(null);
      await Promise.all([loadList(), loadVersions(selectedIcp.id)]);
      setNotice(`Activated "${data.icp.name}" using immutable version v${data.version.version}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setActivating(false);
    }
  }

  async function handleConfirmArchive() {
    if (!selectedIcp) return;
    setError("");
    setNotice("");
    setArchiving(true);
    try {
      const data = await apiRequest(`/icps/${selectedIcp.id}/archive`, {
        method: "POST",
        headers,
      });
      setSelectedIcp(data.icp);
      setConfirmArchive(false);
      await Promise.all([loadList(), loadVersions(selectedIcp.id)]);
      setNotice(`Archived "${data.icp.name}". All historical versions remain preserved.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setArchiving(false);
    }
  }

  async function handleInspectVersion(versionId) {
    if (!selectedIcp) return;
    setError("");
    try {
      const data = await apiRequest(`/icps/${selectedIcp.id}/versions/${versionId}`, {
        headers,
      });
      setInspectedVersion(data.version);
    } catch (err) {
      setError(err.message);
    }
  }

  const evidence = Array.isArray(selectedIcp?.evidence) ? selectedIcp.evidence : [];
  const meta = selectedIcp?.metadata || {};
  const assumptions = Array.isArray(meta.assumptions) ? meta.assumptions : [];
  const limitations = Array.isArray(meta.limitations) ? meta.limitations : [];
  const providerMapping = selectedIcp ? mapIcpToProviderFilters(selectedIcp) : null;
  const isArchived = selectedIcp?.status === "ARCHIVED";

  return (
    <div className="space-y-5 font-body">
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

      {/* Header & Controls */}
      <section className="border border-default bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-[20px] font-semibold text-heading">
              Ideal Customer Profiles (ICPs)
            </h2>
            <p className="mt-1 text-caption text-muted">
              Create, version, review evidence, and explicitly activate ICPs grounded in your approved Business Profile.
            </p>
          </div>
          {canCreateEdit && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGenerateSuggestions}
                disabled={suggesting}
                className="bg-brand px-4 py-2 text-caption font-medium text-on-brand transition-colors hover:bg-brand-hover disabled:opacity-60"
              >
                {suggesting ? "Generating..." : "Generate ICP Suggestions"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm((v) => !v)}
                className="bg-surface-dark px-4 py-2 text-caption font-medium text-on-dark transition-colors hover:bg-ink-hover"
              >
                {showCreateForm ? "Cancel" : "+ New ICP"}
              </button>
            </div>
          )}
        </div>

        {/* Status Filter */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {["ALL", "DRAFT", "ACTIVE", "ARCHIVED"].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`border px-3 py-1 text-[12px] font-semibold ${
                statusFilter === status
                  ? "border-brand bg-brand-soft text-brand-strong"
                  : "border-default bg-white text-secondary hover:border-strong"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Manual Create Form */}
        {showCreateForm && canCreateEdit && (
          <form onSubmit={handleCreateManual} className="mt-5 grid grid-cols-1 gap-4 border border-default bg-[#faf9fe] p-5 md:grid-cols-2">
            <div className="md:col-span-2 text-[14px] font-semibold text-heading">
              Create manual ICP
            </div>
            <div>
              <label htmlFor="icp-create-name" className="mb-1 block text-[13px] font-medium text-primary">
                ICP name
              </label>
              <input
                id="icp-create-name"
                type="text"
                value={createForm.name}
                onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Mid-Market EdTech Colleges"
                required
                className="w-full border border-default bg-white px-3.5 py-2 text-caption"
              />
            </div>
            <div>
              <label htmlFor="icp-create-industries" className="mb-1 block text-[13px] font-medium text-primary">
                Industries (one per line)
              </label>
              <input
                id="icp-create-industries"
                type="text"
                value={createForm.industries}
                onChange={(e) => setCreateForm((f) => ({ ...f, industries: e.target.value }))}
                placeholder="Education"
                className="w-full border border-default bg-white px-3.5 py-2 text-caption"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="icp-create-desc" className="mb-1 block text-[13px] font-medium text-primary">
                Description
              </label>
              <textarea
                id="icp-create-desc"
                rows={2}
                value={createForm.description}
                onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full border border-default bg-white px-3.5 py-2 text-caption"
              />
            </div>
            <div>
              <label htmlFor="icp-create-geo" className="mb-1 block text-[13px] font-medium text-primary">
                Geographies (one per line)
              </label>
              <textarea
                id="icp-create-geo"
                rows={2}
                value={createForm.geographies}
                onChange={(e) => setCreateForm((f) => ({ ...f, geographies: e.target.value }))}
                className="w-full border border-default bg-white px-3.5 py-2 text-caption"
              />
            </div>
            <div>
              <label htmlFor="icp-create-titles" className="mb-1 block text-[13px] font-medium text-primary">
                Job titles (one per line)
              </label>
              <textarea
                id="icp-create-titles"
                rows={2}
                value={createForm.jobTitles}
                onChange={(e) => setCreateForm((f) => ({ ...f, jobTitles: e.target.value }))}
                className="w-full border border-default bg-white px-3.5 py-2 text-caption"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={creating}
                className="bg-surface-dark px-5 py-2.5 text-caption font-medium text-on-dark hover:bg-ink-hover disabled:opacity-60"
              >
                {creating ? "Creating..." : "Create ICP"}
              </button>
            </div>
          </form>
        )}

        {/* ICP List */}
        {loading ? (
          <p className="mt-5 text-caption text-muted">Loading ICP profiles...</p>
        ) : icps.length === 0 ? (
          <div className="mt-5 border border-default bg-[#faf9fe] p-6 text-center text-caption text-muted">
            No ICP profiles found. Create one manually or click <strong>Generate ICP Suggestions</strong> from your approved Business Profile.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {icps.map((item) => (
              <div
                key={item.id}
                className={`border p-4 text-caption transition-colors ${
                  selectedId === item.id ? "border-brand bg-[#faf9fe]" : "border-default bg-white"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-heading text-[16px] font-semibold text-heading">
                    {item.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`px-2 py-0.5 text-badge font-semibold ${STATUS_BADGE[item.status] || STATUS_BADGE.DRAFT}`}>
                      {item.status}
                    </span>
                    <span className={`px-2 py-0.5 text-badge font-semibold ${ORIGIN_BADGE[item.origin] || ORIGIN_BADGE.MANUAL}`}>
                      {item.origin}
                    </span>
                  </div>
                </div>
                {item.description && (
                  <p className="mt-1.5 line-clamp-2 text-secondary">{item.description}</p>
                )}
                <div className="mt-2.5 flex flex-wrap gap-3 text-[12px] text-muted">
                  <span>Version: <strong>v{item.currentVersion}</strong></span>
                  {item.activeVersion && (
                    <span className="text-[#12693e]">
                      Active: <strong>v{item.activeVersion.version}</strong>
                    </span>
                  )}
                  {Array.isArray(item.industries) && item.industries.length > 0 && (
                    <span>Industries: {item.industries.slice(0, 2).join(", ")}</span>
                  )}
                  {Array.isArray(item.geographies) && item.geographies.length > 0 && (
                    <span>Geo: {item.geographies.slice(0, 2).join(", ")}</span>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-muted">
                    Updated {new Date(item.updatedAt).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenIcp(item.id)}
                    className="border border-default bg-white px-3 py-1 text-[12px] font-medium text-primary hover:border-brand hover:text-brand"
                  >
                    Open
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Selected ICP Detail Panel */}
      {selectedIcp && (
        <section className="border border-default bg-surface p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading text-[20px] font-semibold text-heading">
                  {selectedIcp.name}
                </h3>
                <span className={`px-2 py-0.5 text-badge font-semibold ${STATUS_BADGE[selectedIcp.status] || STATUS_BADGE.DRAFT}`}>
                  {selectedIcp.status}
                </span>
                <span className={`px-2 py-0.5 text-badge font-semibold ${ORIGIN_BADGE[selectedIcp.origin] || ORIGIN_BADGE.MANUAL}`}>
                  {selectedIcp.origin}
                </span>
                <span className="text-[12px] text-muted">
                  v{selectedIcp.currentVersion}
                </span>
                {selectedIcp.activeVersion && (
                  <span className="bg-[#e8f8f0] px-2 py-0.5 text-[11px] font-semibold text-[#12693e]">
                    ACTIVE: v{selectedIcp.activeVersion.version}
                  </span>
                )}
              </div>
              {meta.rationale && (
                <p className="mt-1.5 text-caption text-secondary">
                  <strong>AI rationale:</strong> {meta.rationale}
                </p>
              )}
            </div>

            {canActivateArchive && !isArchived && (
              <div className="flex flex-wrap items-center gap-2">
                {confirmActivate ? (
                  <div className="flex items-center gap-2 border border-[#bce5cf] bg-[#e8f8f0] px-3 py-1.5 text-caption">
                    <span>Activate <strong>v{confirmActivate.version}</strong>?</span>
                    <button
                      type="button"
                      onClick={handleConfirmActivate}
                      disabled={activating}
                      className="bg-brand px-3 py-1 font-medium text-on-brand hover:bg-brand-hover disabled:opacity-60"
                    >
                      {activating ? "Activating..." : "Confirm activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmActivate(null)}
                      className="border border-default bg-white px-2.5 py-1 text-primary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const latest = versions.find((v) => v.version === selectedIcp.currentVersion) || versions[0];
                      if (latest) setConfirmActivate({ versionId: latest.id, version: latest.version });
                    }}
                    className="bg-brand px-4 py-2 text-caption font-medium text-on-brand hover:bg-brand-hover"
                  >
                    Activate v{selectedIcp.currentVersion}
                  </button>
                )}

                {confirmArchive ? (
                  <div className="flex items-center gap-2 border border-[#f8cbd1] bg-[#fdecef] px-3 py-1.5 text-caption">
                    <span>Archive ICP?</span>
                    <button
                      type="button"
                      onClick={handleConfirmArchive}
                      disabled={archiving}
                      className="bg-[#9c1f2e] px-3 py-1 font-medium text-white disabled:opacity-60"
                    >
                      {archiving ? "Archiving..." : "Confirm archive"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmArchive(false)}
                      className="border border-default bg-white px-2.5 py-1 text-primary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmArchive(true)}
                    className="border border-default bg-white px-3 py-2 text-caption text-primary hover:border-strong"
                  >
                    Archive
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Detail Sub-tabs */}
          <div className="mt-5 flex flex-wrap gap-2 border-b border-default pb-3">
            {[
              { id: "editor", label: "Editor & Evidence" },
              { id: "history", label: `Version History (${versions.length})` },
              { id: "mapping", label: "Provider Filter Mapping" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDetailTab(t.id)}
                className={`px-3 py-1.5 text-caption font-medium ${
                  detailTab === t.id
                    ? "bg-brand-soft text-brand-strong"
                    : "text-secondary hover:bg-[#f4f3f7]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: Editor & Evidence */}
          {detailTab === "editor" && (
            <div className="mt-5 space-y-6">
              <form onSubmit={handleSaveVersion} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="icp-edit-name" className="mb-1 block text-[13px] font-medium text-primary">
                    Name
                  </label>
                  <input
                    id="icp-edit-name"
                    type="text"
                    value={editorForm.name}
                    onChange={(e) => setEditorForm((f) => ({ ...f, name: e.target.value }))}
                    disabled={!canCreateEdit || isArchived}
                    required
                    className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
                  />
                </div>
                <div>
                  <label htmlFor="icp-edit-note" className="mb-1 block text-[13px] font-medium text-primary">
                    Change note (optional)
                  </label>
                  <input
                    id="icp-edit-note"
                    type="text"
                    value={editorForm.changeNote}
                    onChange={(e) => setEditorForm((f) => ({ ...f, changeNote: e.target.value }))}
                    disabled={!canCreateEdit || isArchived}
                    placeholder="e.g. Narrowed target company size"
                    className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="icp-edit-desc" className="mb-1 block text-[13px] font-medium text-primary">
                    Description
                  </label>
                  <textarea
                    id="icp-edit-desc"
                    rows={2}
                    value={editorForm.description}
                    onChange={(e) => setEditorForm((f) => ({ ...f, description: e.target.value }))}
                    disabled={!canCreateEdit || isArchived}
                    className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
                  />
                </div>
                {[
                  ["industries", "Industries (one per line)"],
                  ["geographies", "Geographies (one per line)"],
                  ["companySizes", "Company sizes (one per line)"],
                  ["jobTitles", "Job titles (one per line)"],
                  ["departments", "Departments (one per line)"],
                  ["seniorities", "Seniorities (one per line)"],
                  ["keywords", "Keywords (one per line)"],
                  ["exclusions", "Exclusions (one per line)"],
                  ["signals", "Buying signals (one per line)"],
                ].map(([key, label]) => (
                  <div key={key} className={key === "signals" ? "md:col-span-2" : ""}>
                    <label htmlFor={`icp-edit-${key}`} className="mb-1 block text-[13px] font-medium text-primary">
                      {label}
                    </label>
                    <textarea
                      id={`icp-edit-${key}`}
                      rows={2}
                      value={editorForm[key]}
                      onChange={(e) => setEditorForm((f) => ({ ...f, [key]: e.target.value }))}
                      disabled={!canCreateEdit || isArchived}
                      className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
                    />
                  </div>
                ))}

                {canCreateEdit && !isArchived && (
                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="bg-surface-dark px-5 py-2.5 text-caption font-medium text-on-dark hover:bg-ink-hover disabled:opacity-60"
                    >
                      {saving ? "Saving..." : "Save new version"}
                    </button>
                  </div>
                )}
              </form>

              {/* Evidence & Confidence */}
              {evidence.length > 0 && (
                <div className="border-t border-default pt-5">
                  <h4 className="font-heading text-[16px] font-semibold text-heading">
                    Evidence &amp; Provenance ({evidence.length})
                  </h4>
                  <div className="mt-3 divide-y divide-default">
                    {evidence.map((ev, idx) => (
                      <div key={`${ev.field}-${idx}`} className="py-3 text-caption">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-heading">{ev.field}</span>
                          <span className={`px-2 py-0.5 text-badge font-semibold ${EVIDENCE_BADGE[ev.sourceType] || EVIDENCE_BADGE.UNKNOWN}`}>
                            {ev.sourceType}
                          </span>
                          {ev.confidence && (
                            <span className={`px-2 py-0.5 text-badge font-semibold ${CONFIDENCE_BADGE[ev.confidence] || CONFIDENCE_BADGE.MEDIUM}`}>
                              {ev.confidence}
                            </span>
                          )}
                          {ev.sanitizedReason && (
                            <span className="bg-[#fdecef] px-2 py-0.5 text-badge font-semibold text-[#9c1f2e]">
                              SANITIZED: {ev.sanitizedReason}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-primary">{ev.value}</p>
                        {ev.excerpt && <p className="mt-0.5 text-muted">Evidence: {ev.excerpt}</p>}
                        {ev.sourceUrl?.startsWith("urn:briefberry:document:") ? (
                          <span className="mt-0.5 block text-muted">Uploaded business document</span>
                        ) : ev.sourceUrl && (
                          <a href={ev.sourceUrl} target="_blank" rel="noreferrer" className="mt-0.5 inline-block text-brand hover:underline">
                            {ev.sourceUrl}
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Assumptions & Limitations (kept separate from verified facts) */}
              {(assumptions.length > 0 || limitations.length > 0) && (
                <div className="grid grid-cols-1 gap-4 border-t border-default pt-5 md:grid-cols-2 text-caption">
                  {assumptions.length > 0 && (
                    <div className="border border-[#f5dfa6] bg-[#fffaf0] p-4">
                      <div className="text-[12px] font-semibold uppercase text-[#7a4f00]">
                        AI Assumptions (Not Verified Facts)
                      </div>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-primary">
                        {assumptions.map((a) => (
                          <li key={a}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {limitations.length > 0 && (
                    <div className="border border-default bg-[#faf9fe] p-4">
                      <div className="text-[12px] font-semibold uppercase text-muted">
                        Limitations / Unknowns
                      </div>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-primary">
                        {limitations.map((l) => (
                          <li key={l}>{l}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Version History */}
          {detailTab === "history" && (
            <div className="mt-5 space-y-4">
              {loadingVersions ? (
                <p className="text-caption text-muted">Loading version history...</p>
              ) : versions.length === 0 ? (
                <p className="text-caption text-muted">No versions recorded.</p>
              ) : (
                <ul className="space-y-2">
                  {versions.map((ver) => (
                    <li
                      key={ver.id}
                      className="flex flex-wrap items-center justify-between gap-2 border border-default px-4 py-3 text-caption"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-heading">v{ver.version}</span>
                        <span className={`px-2 py-0.5 text-badge font-semibold ${STATUS_BADGE[ver.status] || STATUS_BADGE.DRAFT}`}>
                          {ver.status}
                        </span>
                        {selectedIcp.activeVersionId === ver.id && (
                          <span className="bg-[#e8f8f0] px-2 py-0.5 text-[11px] font-semibold text-[#12693e]">
                            CURRENT ACTIVE
                          </span>
                        )}
                        {ver.changeNote && <span className="text-secondary">— {ver.changeNote}</span>}
                        <span className="text-[12px] text-muted">
                          by {ver.createdBy?.name || ver.createdBy?.email || "System"} ·{" "}
                          {new Date(ver.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleInspectVersion(ver.id)}
                          className="border border-default bg-white px-2.5 py-1 text-[12px] text-primary hover:border-brand"
                        >
                          Inspect snapshot
                        </button>
                        {canActivateArchive && !isArchived && selectedIcp.activeVersionId !== ver.id && (
                          <button
                            type="button"
                            onClick={() => setConfirmActivate({ versionId: ver.id, version: ver.version })}
                            className="border border-[#bce5cf] bg-[#e8f8f0] px-2.5 py-1 text-[12px] font-medium text-[#12693e]"
                          >
                            Activate
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {inspectedVersion && (
                <div className="border border-brand bg-[#faf9fe] p-4 text-caption">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-heading">
                      Immutable Snapshot — v{inspectedVersion.version}
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedVersion(null)}
                      className="text-muted hover:text-primary"
                    >
                      Close
                    </button>
                  </div>
                  <pre className="mt-2 max-h-80 overflow-auto bg-white p-3 text-[12px] border border-default">
                    {JSON.stringify(inspectedVersion.snapshot, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Provider Filter Mapping */}
          {detailTab === "mapping" && providerMapping && (
            <div className="mt-5 space-y-4 text-caption">
              <div className="border border-[#f5dfa6] bg-[#fffaf0] px-4 py-3 text-[#7a4f00]">
                <strong>{providerMapping.providerName}:</strong> {providerMapping.disclosure}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="border border-default p-4">
                  <h4 className="font-semibold text-heading">
                    {providerMapping.providerConfigured
                      ? "Supported Provider Filters"
                      : "Future Canonical Filters (Not Active Yet)"}
                  </h4>
                  {providerMapping.supportedFilters.length === 0 ? (
                    <p className="mt-2 text-muted">No mappable criteria populated yet.</p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {providerMapping.supportedFilters.map((f) => (
                        <li key={f.field} className="border border-default bg-[#faf9fe] px-3 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-heading">{f.label}</span>
                            <code className="text-[11px] text-muted">{f.providerParam}</code>
                          </div>
                          <div className="mt-1 text-secondary">{f.values.join(", ")}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="border border-default p-4">
                  <h4 className="font-semibold text-heading">
                    Unsupported / Non-Provider Filters
                  </h4>
                  {providerMapping.unsupportedFilters.length === 0 ? (
                    <p className="mt-2 text-muted">No unsupported criteria populated on this ICP.</p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {providerMapping.unsupportedFilters.map((f) => (
                        <li key={f.field} className="border border-[#f8cbd1] bg-[#fdecef] px-3 py-2">
                          <div className="font-semibold text-[#9c1f2e]">{f.label}</div>
                          <div className="mt-0.5 text-primary">{f.values.join(", ")}</div>
                          <div className="mt-1 text-[12px] text-[#7a1e2a]">{f.reason}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default IcpsView;
