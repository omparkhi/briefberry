import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api.js";

const CLAIM_BADGE = {
  SOURCE: "bg-[#e8f8f0] text-[#12693e]",
  INFERRED: "bg-brand-soft text-brand-strong",
  UNKNOWN: "bg-[#f4f3f7] text-muted",
  USER_CONFIRMED: "bg-[#e6f0ff] text-[#1b4f9c]",
};

const CONFIDENCE_BADGE = {
  HIGH: "bg-[#e8f8f0] text-[#12693e]",
  MEDIUM: "bg-[#fff6e5] text-[#9a6300]",
  LOW: "bg-[#fdecef] text-[#9c1f2e]",
};

const EMPTY_FORM = {
  companyName: "",
  websiteUrl: "",
  description: "",
  productsServicesText: "",
  productFeaturesText: "",
  buyerPersonasText: "",
  problemsSolvedText: "",
  differentiatorsText: "",
  industriesServedText: "",
  businessModel: "",
  valueProposition: "",
  targetCustomers: "",
  targetGeography: "",
  preferredLanguage: "en",
  messagingTone: "",
  companyContext: "",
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

function profileToForm(profile) {
  if (!profile) return { ...EMPTY_FORM };
  const intel = profile.analysisMeta?.intelligence || {};
  return {
    companyName: profile.companyName || "",
    websiteUrl: profile.websiteUrl || "",
    description: profile.description || "",
    productsServicesText: arrayToLines(profile.productsServices),
    productFeaturesText: arrayToLines(intel.productFeatures),
    buyerPersonasText: arrayToLines(intel.buyerPersonas),
    problemsSolvedText: arrayToLines(intel.problemsSolved),
    differentiatorsText: arrayToLines(intel.differentiators),
    industriesServedText: arrayToLines(intel.industriesServed),
    businessModel: intel.businessModel || "",
    valueProposition: profile.valueProposition || "",
    targetCustomers: profile.targetCustomers || "",
    targetGeography: profile.targetGeography || "",
    preferredLanguage: profile.preferredLanguage || "en",
    messagingTone: profile.messagingTone || "",
    companyContext: profile.companyContext || "",
  };
}

export function BusinessProfileView({ organizationId, role }) {
  const canEdit = role === "OWNER" || role === "ADMIN" || role === "MANAGER";
  const canApprove = role === "OWNER" || role === "ADMIN";

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [latestJob, setLatestJob] = useState(null);
  const [hasApprovedContext, setHasApprovedContext] = useState(false);

  const [analyzeUrl, setAnalyzeUrl] = useState("");
  const [analyzing, setAnalyzing] = useState(false);

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [claimsDraft, setClaimsDraft] = useState([]);
  const [editingClaimIdx, setEditingClaimIdx] = useState(null);
  const [saving, setSaving] = useState(false);
  const [approving, setApproving] = useState(false);
  const [confirmApprove, setConfirmApprove] = useState(false);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const headers = { "X-Organization-Id": organizationId };

  const fetchBundle = useCallback(async ({ hydrateForm = false } = {}) => {
    const data = await apiRequest("/business-profile", { headers: { "X-Organization-Id": organizationId } });
    setProfile(data.profile || null);
    setLatestJob(data.latestAnalysisJob || null);
    setHasApprovedContext(Boolean(data.hasApprovedContext));
    if (hydrateForm && data.profile) {
      setForm(profileToForm(data.profile));
      setClaimsDraft(Array.isArray(data.profile.claims) ? data.profile.claims : []);
      if (!analyzeUrl && data.profile.websiteUrl) {
        setAnalyzeUrl(data.profile.websiteUrl);
      }
    }
    return data;
  }, [organizationId, analyzeUrl]);

  useEffect(() => {
    if (!organizationId) return;
    let active = true;

    apiRequest("/business-profile", { headers: { "X-Organization-Id": organizationId } })
      .then((data) => {
        if (!active) return;
        setProfile(data.profile || null);
        setLatestJob(data.latestAnalysisJob || null);
        setHasApprovedContext(Boolean(data.hasApprovedContext));
        setForm(profileToForm(data.profile));
        setClaimsDraft(Array.isArray(data.profile?.claims) ? data.profile.claims : []);
        setAnalyzeUrl(data.profile?.websiteUrl || data.latestAnalysisJob?.websiteUrl || "");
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
  }, [organizationId]);

  // Poll automatically while a website analysis job is QUEUED or PROCESSING
  const isJobActive = latestJob?.status === "QUEUED" || latestJob?.status === "PROCESSING";
  useEffect(() => {
    if (!organizationId || !isJobActive) return;

    const timer = setInterval(() => {
      fetchBundle()
        .then((data) => {
          if (data.latestAnalysisJob?.status === "COMPLETED") {
            setForm(profileToForm(data.profile));
            setClaimsDraft(Array.isArray(data.profile?.claims) ? data.profile.claims : []);
            setNotice("Website analysis completed. Review the draft profile and approve when ready.");
          }
        })
        .catch(() => {});
    }, 2500);

    return () => clearInterval(timer);
  }, [organizationId, isJobActive, fetchBundle]);

  async function handleAnalyze(e) {
    if (e) e.preventDefault();
    setError("");
    setNotice("");
    const trimmed = analyzeUrl.trim();
    if (!trimmed) {
      setError("Enter a public website URL to analyze.");
      return;
    }

    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    setAnalyzing(true);
    try {
      const data = await apiRequest("/business-profile/analyze", {
        method: "POST",
        headers,
        body: { websiteUrl: candidate },
      });
      setLatestJob(data.job);
      setAnalyzeUrl(candidate);
      setNotice(
        data.deduplicated
          ? "An analysis for this website is already in progress."
          : "Website analysis queued. Progress will update automatically."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const payload = {
        companyName: form.companyName.trim() || null,
        websiteUrl: form.websiteUrl.trim() || null,
        description: form.description.trim() || null,
        productsServices: linesToArray(form.productsServicesText),
        productFeatures: linesToArray(form.productFeaturesText),
        buyerPersonas: linesToArray(form.buyerPersonasText),
        problemsSolved: linesToArray(form.problemsSolvedText),
        differentiators: linesToArray(form.differentiatorsText),
        industriesServed: linesToArray(form.industriesServedText),
        businessModel: form.businessModel.trim() || null,
        valueProposition: form.valueProposition.trim() || null,
        targetCustomers: form.targetCustomers.trim() || null,
        targetGeography: form.targetGeography.trim() || null,
        preferredLanguage: form.preferredLanguage.trim() || "en",
        messagingTone: form.messagingTone.trim() || null,
        companyContext: form.companyContext.trim() || null,
        ...(claimsDraft.length > 0 ? { claims: claimsDraft } : {}),
      };

      const data = await apiRequest("/business-profile", {
        method: "PUT",
        headers,
        body: payload,
      });
      setProfile(data.profile);
      setForm(profileToForm(data.profile));
      setClaimsDraft(Array.isArray(data.profile?.claims) ? data.profile.claims : []);
      setEditingClaimIdx(null);
      setHasApprovedContext(Boolean(data.profile?.approvedSnapshot));
      setNotice("Draft business profile saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleApprove() {
    setError("");
    setNotice("");
    setApproving(true);
    try {
      const data = await apiRequest("/business-profile/approve", {
        method: "POST",
        headers,
      });
      setProfile(data.profile);
      setHasApprovedContext(true);
      setConfirmApprove(false);
      setNotice("Business profile approved and saved as the active AI context.");
    } catch (err) {
      setError(err.message);
    } finally {
      setApproving(false);
    }
  }

  function handleConfirmClaim(idx) {
    setClaimsDraft((prev) =>
      prev.map((claim, i) => {
        if (i !== idx) return claim;
        return {
          ...claim,
          originalAiSourceType:
            claim.originalAiSourceType ??
            (claim.sourceType !== "USER_CONFIRMED" ? claim.sourceType : null),
          sourceType: "USER_CONFIRMED",
          userConfirmed: true,
          flaggedUnsupported: false,
        };
      })
    );
    setNotice("Claim marked as confirmed. Click Save draft to persist.");
  }

  function handleUpdateClaimValue(idx, newValue) {
    setClaimsDraft((prev) =>
      prev.map((claim, i) => {
        if (i !== idx) return claim;
        return {
          ...claim,
          originalAiValue: claim.originalAiValue ?? claim.value,
          originalAiSourceType:
            claim.originalAiSourceType ??
            (claim.sourceType !== "USER_CONFIRMED" ? claim.sourceType : null),
          value: newValue,
          sourceType: "USER_CONFIRMED",
          userConfirmed: true,
          flaggedUnsupported: false,
        };
      })
    );
  }

  if (loading) {
    return (
      <section className="card">
        <div className="muted">Loading business profile...</div>
      </section>
    );
  }

  const claims = claimsDraft;
  const sources = Array.isArray(profile?.sources) ? profile.sources : [];
  const versions = Array.isArray(profile?.versions) ? profile.versions : [];
  const crawl = profile?.analysisMeta?.crawl || null;
  const fieldsNeedingConfirmation = [
    !form.description.trim() && "Company description",
    !form.productsServicesText.trim() && "Products & services",
    !form.valueProposition.trim() && "Value proposition",
    !form.targetCustomers.trim() && "Target customers",
    !form.targetGeography.trim() && "Target geography",
    !form.messagingTone.trim() && "Messaging tone",
  ].filter(Boolean);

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

      {/* Website Analysis Card */}
      <section className="border border-default bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-[20px] font-semibold text-heading">
              Business Profile &amp; Website Analysis
            </h2>
            <p className="mt-1 text-caption text-muted">
              Analyze your public website asynchronously. AI proposes a draft with source evidence — approved context is never overwritten automatically.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {profile?.status === "APPROVED" ? (
              <span className="inline-block bg-[#e8f8f0] px-2.5 py-1 text-badge font-semibold text-[#12693e]">
                APPROVED · v{profile.version}
              </span>
            ) : profile ? (
              <span className="inline-block bg-brand-soft px-2.5 py-1 text-badge font-semibold text-brand-strong">
                DRAFT · v{profile.version}
              </span>
            ) : (
              <span className="inline-block bg-[#f4f3f7] px-2.5 py-1 text-badge font-semibold text-muted">
                NOT STARTED
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleAnalyze} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="bp-analyze-url" className="sr-only">
            Website URL
          </label>
          <input
            id="bp-analyze-url"
            type="text"
            value={analyzeUrl}
            onChange={(e) => setAnalyzeUrl(e.target.value)}
            placeholder="https://yourcompany.com"
            disabled={!canEdit || isJobActive || analyzing}
            className="flex-1 border border-default bg-surface px-4 py-2.5 text-caption text-primary placeholder:text-muted/60 focus:border-brand focus:outline-none disabled:bg-[#f4f3f7]"
          />
          {canEdit && (
            <button
              type="submit"
              disabled={analyzing || isJobActive}
              className="whitespace-nowrap bg-surface-dark px-5 py-2.5 text-caption font-medium text-on-dark transition-colors hover:bg-ink-hover disabled:opacity-60"
            >
              {analyzing || isJobActive ? "Analyzing..." : "Analyze website"}
            </button>
          )}
        </form>

        {/* Live Job Progress / Status */}
        {latestJob && (
          <div className="mt-4 border border-default bg-[#faf9fe] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-caption">
              <div className="font-medium text-heading">
                Status: <span className="uppercase text-brand-strong">{latestJob.status}</span>
                {latestJob.currentStep ? ` — ${latestJob.currentStep}` : ""}
              </div>
              <div className="text-muted">
                {latestJob.progress}% · {latestJob.pagesFetched} page(s)
              </div>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden bg-brand-tint">
              <div
                className={`h-full transition-all duration-300 ${
                  latestJob.status === "FAILED" ? "bg-[#d9384a]" : "bg-brand"
                }`}
                style={{ width: `${Math.max(latestJob.progress || 0, 5)}%` }}
              />
            </div>
            {latestJob.status === "QUEUED" && (
              <p className="mt-2 text-[12.5px] text-brand-strong">
                Waiting for background worker pickup. If this stays queued, make sure the worker process is running (<code>npm run worker:dev</code> in <code>server/</code>).
              </p>
            )}
            {latestJob.status === "FAILED" && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-caption text-[#9c1f2e]">
                <span>{latestJob.errorMessage || "Website analysis failed."}</span>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => handleAnalyze()}
                    className="border border-[#f8cbd1] bg-white px-3 py-1 font-semibold text-[#9c1f2e] hover:bg-[#fdecef]"
                  >
                    Retry analysis
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Crawl Diagnostics Summary */}
        {crawl && (
          <div className="mt-4 border border-default bg-surface p-4 text-caption">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-heading">
                Website Discovery Summary
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="bg-[#f4f3f7] px-2 py-0.5 text-secondary">
                  robots.txt: <strong>{crawl.robotsStatus || "unknown"}</strong>
                </span>
                {crawl.isSpaDetected && (
                  <span className="bg-brand-soft px-2 py-0.5 font-semibold text-brand-strong">
                    JS SPA Detected
                  </span>
                )}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <div className="border border-default bg-[#faf9fe] px-3 py-2">
                <div className="text-[11px] uppercase text-muted">Discovered</div>
                <div className="text-[16px] font-semibold text-heading">{crawl.discoveredCount ?? 0}</div>
              </div>
              <div className="border border-default bg-[#faf9fe] px-3 py-2">
                <div className="text-[11px] uppercase text-muted">Fetched</div>
                <div className="text-[16px] font-semibold text-heading">{crawl.fetchedCount ?? 0}</div>
              </div>
              <div className="border border-default bg-[#faf9fe] px-3 py-2">
                <div className="text-[11px] uppercase text-muted">JS Rendered</div>
                <div className="text-[16px] font-semibold text-brand-strong">{crawl.renderedCount ?? 0}</div>
              </div>
              <div className="border border-default bg-[#faf9fe] px-3 py-2">
                <div className="text-[11px] uppercase text-muted">Skipped</div>
                <div className="text-[16px] font-semibold text-secondary">{crawl.skippedCount ?? 0}</div>
              </div>
              <div className="border border-default bg-[#faf9fe] px-3 py-2">
                <div className="text-[11px] uppercase text-muted">Failed</div>
                <div className="text-[16px] font-semibold text-[#9c1f2e]">{crawl.failedCount ?? 0}</div>
              </div>
            </div>

            {Array.isArray(crawl.fetchedPages) && crawl.fetchedPages.length > 0 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-[12.5px] font-medium text-brand hover:underline">
                  View fetched pages ({crawl.fetchedPages.length})
                </summary>
                <ul className="mt-2 space-y-1.5 text-[12px]">
                  {crawl.fetchedPages.map((p) => (
                    <li
                      key={p.url}
                      className="flex flex-wrap items-center justify-between gap-2 border border-default px-2.5 py-1.5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`px-1.5 py-0.5 text-[10.5px] font-semibold uppercase ${
                            p.fetchMethod === "playwright"
                              ? "bg-brand-soft text-brand-strong"
                              : "bg-[#e8f8f0] text-[#12693e]"
                          }`}
                        >
                          {p.fetchMethod === "playwright" ? "JS" : "HTTP"}
                        </span>
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noreferrer"
                          className="truncate text-brand hover:underline"
                        >
                          {p.title || p.url}
                        </a>
                      </div>
                      <span className="shrink-0 text-muted">
                        {p.category || "page"} · {p.textLength ?? 0} chars
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {Array.isArray(crawl.skippedPages) && crawl.skippedPages.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer text-[12.5px] font-medium text-muted hover:text-primary">
                  View skipped pages ({crawl.skippedPages.length})
                </summary>
                <ul className="mt-2 space-y-1 text-[12px] text-secondary">
                  {crawl.skippedPages.map((s) => (
                    <li key={`${s.url}-${s.reason}`} className="flex flex-wrap items-center justify-between gap-2 border border-default px-2.5 py-1">
                      <span className="truncate break-all">{s.url}</span>
                      <span className="shrink-0 bg-[#f4f3f7] px-1.5 py-0.5 text-[10.5px] font-semibold text-muted">
                        {s.reason}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </section>

      {/* Profile Editor Card */}
      <section className="border border-default bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-[18px] font-semibold text-heading">
              Company Context Editor
            </h3>
            <p className="text-caption text-muted">
              {hasApprovedContext
                ? "An approved AI context snapshot is active for downstream modules."
                : "Approve this profile before AI agents and ICP builders can use it."}
            </p>
          </div>
          {canApprove && profile && profile.status !== "APPROVED" && (
            confirmApprove ? (
              <div className="flex items-center gap-2">
                <span className="text-caption text-muted">Confirm approval?</span>
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={approving}
                  className="bg-brand px-4 py-2 text-caption font-medium text-on-brand hover:bg-brand-hover disabled:opacity-60"
                >
                  {approving ? "Approving..." : "Yes, approve"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmApprove(false)}
                  className="border border-default bg-white px-3 py-2 text-caption text-primary"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmApprove(true)}
                className="bg-brand px-4 py-2 text-caption font-medium text-on-brand transition-colors hover:bg-brand-hover"
              >
                Approve profile
              </button>
            )
          )}
        </div>

        {fieldsNeedingConfirmation.length > 0 && (
          <div className="mt-4 border border-[#f5dfa6] bg-[#fffaf0] px-4 py-3 text-[12.5px] text-[#7a4f00]">
            <strong>Needs confirmation:</strong> {fieldsNeedingConfirmation.join(", ")}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="bp-company-name" className="mb-1 block text-[13px] font-medium text-primary">
              Company name
            </label>
            <input
              id="bp-company-name"
              type="text"
              value={form.companyName}
              onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div>
            <label htmlFor="bp-website-url" className="mb-1 block text-[13px] font-medium text-primary">
              Website URL
            </label>
            <input
              id="bp-website-url"
              type="text"
              value={form.websiteUrl}
              onChange={(e) => setForm((f) => ({ ...f, websiteUrl: e.target.value }))}
              disabled={!canEdit}
              placeholder="https://yourcompany.com"
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="bp-description" className="mb-1 block text-[13px] font-medium text-primary">
              Company description
            </label>
            <textarea
              id="bp-description"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div>
            <label htmlFor="bp-products" className="mb-1 block text-[13px] font-medium text-primary">
              Products &amp; services (one per line)
            </label>
            <textarea
              id="bp-products"
              rows={3}
              value={form.productsServicesText}
              onChange={(e) => setForm((f) => ({ ...f, productsServicesText: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div>
            <label htmlFor="bp-value-prop" className="mb-1 block text-[13px] font-medium text-primary">
              Value proposition
            </label>
            <textarea
              id="bp-value-prop"
              rows={3}
              value={form.valueProposition}
              onChange={(e) => setForm((f) => ({ ...f, valueProposition: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div>
            <label htmlFor="bp-target-customers" className="mb-1 block text-[13px] font-medium text-primary">
              Target customers
            </label>
            <input
              id="bp-target-customers"
              type="text"
              value={form.targetCustomers}
              onChange={(e) => setForm((f) => ({ ...f, targetCustomers: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div>
            <label htmlFor="bp-target-geo" className="mb-1 block text-[13px] font-medium text-primary">
              Target geography
            </label>
            <input
              id="bp-target-geo"
              type="text"
              value={form.targetGeography}
              onChange={(e) => setForm((f) => ({ ...f, targetGeography: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div>
            <label htmlFor="bp-language" className="mb-1 block text-[13px] font-medium text-primary">
              Preferred language
            </label>
            <input
              id="bp-language"
              type="text"
              value={form.preferredLanguage}
              onChange={(e) => setForm((f) => ({ ...f, preferredLanguage: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div>
            <label htmlFor="bp-tone" className="mb-1 block text-[13px] font-medium text-primary">
              Messaging tone
            </label>
            <input
              id="bp-tone"
              type="text"
              value={form.messagingTone}
              onChange={(e) => setForm((f) => ({ ...f, messagingTone: e.target.value }))}
              disabled={!canEdit}
              placeholder="e.g. Direct, consultative, professional"
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="bp-business-model" className="mb-1 block text-[13px] font-medium text-primary">
              Business model
            </label>
            <input
              id="bp-business-model"
              type="text"
              value={form.businessModel}
              onChange={(e) => setForm((f) => ({ ...f, businessModel: e.target.value }))}
              disabled={!canEdit}
              placeholder="e.g. B2B SaaS subscription, usage-based"
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div>
            <label htmlFor="bp-features" className="mb-1 block text-[13px] font-medium text-primary">
              Product features (one per line)
            </label>
            <textarea
              id="bp-features"
              rows={3}
              value={form.productFeaturesText}
              onChange={(e) => setForm((f) => ({ ...f, productFeaturesText: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div>
            <label htmlFor="bp-problems" className="mb-1 block text-[13px] font-medium text-primary">
              Problems solved (one per line)
            </label>
            <textarea
              id="bp-problems"
              rows={3}
              value={form.problemsSolvedText}
              onChange={(e) => setForm((f) => ({ ...f, problemsSolvedText: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div>
            <label htmlFor="bp-industries" className="mb-1 block text-[13px] font-medium text-primary">
              Industries served (one per line)
            </label>
            <textarea
              id="bp-industries"
              rows={3}
              value={form.industriesServedText}
              onChange={(e) => setForm((f) => ({ ...f, industriesServedText: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div>
            <label htmlFor="bp-personas" className="mb-1 block text-[13px] font-medium text-primary">
              Buyer personas (one per line)
            </label>
            <textarea
              id="bp-personas"
              rows={3}
              value={form.buyerPersonasText}
              onChange={(e) => setForm((f) => ({ ...f, buyerPersonasText: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="bp-differentiators" className="mb-1 block text-[13px] font-medium text-primary">
              Competitive differentiators (one per line)
            </label>
            <textarea
              id="bp-differentiators"
              rows={3}
              value={form.differentiatorsText}
              onChange={(e) => setForm((f) => ({ ...f, differentiatorsText: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="bp-context" className="mb-1 block text-[13px] font-medium text-primary">
              Additional company knowledge / context
            </label>
            <textarea
              id="bp-context"
              rows={3}
              value={form.companyContext}
              onChange={(e) => setForm((f) => ({ ...f, companyContext: e.target.value }))}
              disabled={!canEdit}
              className="w-full border border-default px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
            />
          </div>

          {canEdit && (
            <div className="flex items-center gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="bg-surface-dark px-5 py-2.5 text-caption font-medium text-on-dark transition-colors hover:bg-ink-hover disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save draft"}
              </button>
            </div>
          )}
        </form>
      </section>

      {/* Evidence & Claims (editable + user confirmation) */}
      {claims.length > 0 && (
        <section className="border border-default bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-[18px] font-semibold text-heading">
                Extracted Claims &amp; Evidence
              </h3>
              <p className="mt-0.5 text-[12.5px] text-muted">
                Confirm or correct AI-extracted claims. Original AI evidence is always preserved. Click <strong>Save draft</strong> after changes.
              </p>
            </div>
          </div>
          <div className="mt-4 divide-y divide-default">
            {claims.map((claim, idx) => (
              <div key={`${claim.field}-${idx}`} className="py-3 text-caption">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-heading">{claim.field}</span>
                    <span
                      className={`px-2 py-0.5 text-badge font-semibold ${
                        CLAIM_BADGE[claim.sourceType] || CLAIM_BADGE.UNKNOWN
                      }`}
                    >
                      {claim.sourceType}
                    </span>
                    {claim.confidence && (
                      <span
                        className={`px-2 py-0.5 text-badge font-semibold ${
                          CONFIDENCE_BADGE[claim.confidence] || CONFIDENCE_BADGE.MEDIUM
                        }`}
                      >
                        {claim.confidence}
                      </span>
                    )}
                    {claim.flaggedUnsupported && (
                      <span className="bg-[#fdecef] px-2 py-0.5 text-badge font-semibold text-[#9c1f2e]">
                        UNVERIFIED
                      </span>
                    )}
                  </div>
                  {canEdit && (
                    <div className="flex items-center gap-2">
                      {!claim.userConfirmed && claim.sourceType !== "USER_CONFIRMED" && (
                        <button
                          type="button"
                          onClick={() => handleConfirmClaim(idx)}
                          className="border border-[#c7daf7] bg-[#e6f0ff] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#1b4f9c] hover:bg-[#d5e6ff]"
                        >
                          Confirm
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setEditingClaimIdx(editingClaimIdx === idx ? null : idx)
                        }
                        className="border border-default bg-white px-2.5 py-0.5 text-[11.5px] text-primary hover:border-strong"
                      >
                        {editingClaimIdx === idx ? "Done" : "Edit"}
                      </button>
                    </div>
                  )}
                </div>

                {editingClaimIdx === idx ? (
                  <textarea
                    rows={2}
                    value={claim.value}
                    onChange={(e) => handleUpdateClaimValue(idx, e.target.value)}
                    className="mt-2 w-full border border-brand px-3 py-1.5 text-caption"
                  />
                ) : (
                  <p className="mt-1 text-primary">{claim.value}</p>
                )}

                {claim.originalAiValue && claim.originalAiValue !== claim.value && (
                  <p className="mt-1 text-[12px] text-muted">
                    Original AI value: <em>{claim.originalAiValue}</em>
                  </p>
                )}
                {claim.evidence && <p className="mt-1 text-muted">Evidence: {claim.evidence}</p>}
                {claim.sourceUrl?.startsWith("urn:briefberry:document:") ? (
                  <p className="mt-1 break-all text-muted">Document · {sources.find((s) => s.sourceUrl === claim.sourceUrl)?.title || "Uploaded document"}</p>
                ) : claim.sourceUrl && (
                  <a
                    href={claim.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-brand hover:underline"
                  >
                    {claim.sourceUrl}
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sources & Version History */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="border border-default bg-surface p-6">
          <h3 className="font-heading text-[17px] font-semibold text-heading">
            {sources.some((src) => src.sourceUrl.startsWith("urn:briefberry:document:")) ? "Sources" : "Source Pages"} ({sources.length})
          </h3>
          {sources.length === 0 ? (
            <p className="mt-2 text-caption text-muted">No website pages fetched yet.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {sources.map((src) => (
                <li key={src.id} className="border border-default p-3 text-caption">
                  {src.sourceUrl.startsWith("urn:briefberry:document:") ? (
                    <span className="break-all font-medium">Document · {src.title}</span>
                  ) : <>
                  <a
                    href={src.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-brand hover:underline break-all"
                  >
                    {src.title || src.sourceUrl}
                  </a>
                  <div className="mt-0.5 text-[12px] text-muted break-all">{src.sourceUrl}</div>
                  </>}
                  {src.contentExcerpt && (
                    <p className="mt-1.5 text-[12.5px] text-secondary line-clamp-3">
                      {src.contentExcerpt}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-default bg-surface p-6">
          <h3 className="font-heading text-[17px] font-semibold text-heading">
            Version History ({versions.length})
          </h3>
          {versions.length === 0 ? (
            <p className="mt-2 text-caption text-muted">No profile versions saved yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {versions.map((ver) => (
                <li
                  key={ver.id}
                  className="flex flex-wrap items-center justify-between gap-2 border border-default px-3 py-2 text-caption"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-heading">v{ver.version}</span>
                    <span
                      className={`px-2 py-0.5 text-badge font-semibold ${
                        ver.status === "APPROVED"
                          ? "bg-[#e8f8f0] text-[#12693e]"
                          : "bg-brand-soft text-brand-strong"
                      }`}
                    >
                      {ver.status}
                    </span>
                  </div>
                  <span className="text-[12px] text-muted">
                    {new Date(ver.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default BusinessProfileView;
