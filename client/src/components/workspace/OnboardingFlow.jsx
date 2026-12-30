import { ArrowUp } from "lucide-react";
import briefberryIcon from "../../assets/briefberry-icon.png";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { DocumentDecision, OnboardingConversation, WebsiteMessage } from "./OnboardingConversation.jsx";
import { apiRequest } from "../../lib/api.js";

function websiteCandidate(value) {
  const text = value.trim();
  if (!text || text.length > 2048 || /[\s\\]/.test(text)) return null;
  const candidate = /^https?:\/\//i.test(text) ? text : "https://" + text;
  if (!/^https?:\/\/[^/?#]/i.test(candidate)) return null;

  try {
    const url = new URL(candidate);
    if (url.href.length > 2048) return null;
    const labels = url.hostname.split(".");
    if (url.username || url.password || labels.length < 2 || url.hostname.length > 253) return null;
    if (labels.some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) return null;
    if (!/^[a-z]{2,}$|^xn--/i.test(labels.at(-1))) return null;
    return candidate;
  } catch {
    return null;
  }
}

const CLAIM_BADGE = {
  SOURCE: "bg-[#e8f8f0] text-[#12693e]",
  INFERRED: "bg-brand-soft text-brand-strong",
  UNKNOWN: "bg-[#f4f3f7] text-muted",
};

const CONFIDENCE_BADGE = {
  HIGH: "bg-[#e8f8f0] text-[#12693e]",
  MEDIUM: "bg-[#fff6e5] text-[#9a6300]",
  LOW: "bg-[#fdecef] text-[#9c1f2e]",
};

function profileToForm(profile, orgName = "") {
  return {
    companyName: profile?.companyName || orgName || "",
    websiteUrl: profile?.websiteUrl || "",
    description: profile?.description || "",
    productsServicesText: Array.isArray(profile?.productsServices)
      ? profile.productsServices.join("\n")
      : "",
    valueProposition: profile?.valueProposition || "",
    targetCustomers: profile?.targetCustomers || "",
    targetGeography: profile?.targetGeography || "",
    preferredLanguage: profile?.preferredLanguage || "en",
    messagingTone: profile?.messagingTone || "",
    companyContext: profile?.companyContext || "",
  };
}

function inferInitialStep(bundle) {
  if (!bundle) return "welcome";
  const { profile, latestAnalysisJob, hasApprovedContext } = bundle;
  if (hasApprovedContext && profile?.status === "APPROVED") return "complete";
  if (
    latestAnalysisJob?.status === "QUEUED" ||
    latestAnalysisJob?.status === "PROCESSING"
  ) {
    return "analyzing";
  }
  if (profile) return "review";
  if (latestAnalysisJob?.status === "FAILED") return "analyzing";
  return "welcome";
}

export function OnboardingFlow({
  organization,
  organizationId,
  user,
  role,
  initialBundle,
  onBundleChange,
  onFinishToWorkspace,
}) {
  const canEdit = role === "OWNER" || role === "ADMIN" || role === "MANAGER";
  const canApprove = role === "OWNER" || role === "ADMIN";

  const reduced = useReducedMotion();
  const pendingKey = user?.id && "briefberry:pending-website:" + user.id + ":" + organizationId;
  const [pending] = useState(() => {
    if (!canEdit || !pendingKey || !initialBundle || inferInitialStep(initialBundle) !== "welcome") return null;
    try {
      return websiteCandidate(sessionStorage.getItem(pendingKey) || "");
    } catch {
      return null;
    }
  });
  const [step, setStep] = useState(() => pending ? "documents" : inferInitialStep(initialBundle));
  const [origin, setOrigin] = useState(null);
  const starting = useRef(false);
  const confirmedDocuments = useRef(null);
  const analysisHeading = useRef(null);

  useEffect(() => {
    if (step === "analyzing") analysisHeading.current?.focus({ preventScroll: true });
  }, [step]);

  function rememberWebsite(url) {
    if (!pendingKey) return;
    try {
      if (url) sessionStorage.setItem(pendingKey, url);
      else sessionStorage.removeItem(pendingKey);
    } catch {
      // Private browsing can disable storage. The current attempt still works.
    }
  }

  const [profile, setProfile] = useState(initialBundle?.profile || null);
  const [latestJob, setLatestJob] = useState(initialBundle?.latestAnalysisJob || null);

  const [form, setForm] = useState(() =>
    profileToForm(initialBundle?.profile, organization?.name)
  );
  const [analyzeUrl, setAnalyzeUrl] = useState(
    pending || initialBundle?.profile?.websiteUrl ||
    initialBundle?.latestAnalysisJob?.websiteUrl ||
    ""
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const syncBundle = useCallback(
    (data) => {
      setProfile(data.profile || null);
      setLatestJob(data.latestAnalysisJob || null);
      if (onBundleChange) onBundleChange(data);
    },
    [onBundleChange]
  );

  // Poll while website analysis is active
  const isJobActive =
    latestJob?.status === "QUEUED" || latestJob?.status === "PROCESSING";
  useEffect(() => {
    if (!organizationId || !isJobActive) return;

    let active = true;
    const timer = setInterval(() => {
      apiRequest("/business-profile", {
        headers: { "X-Organization-Id": organizationId },
      })
        .then((data) => {
          if (!active) return;
          syncBundle(data);
          if (data.latestAnalysisJob?.status === "COMPLETED") {
            setForm(profileToForm(data.profile, organization?.name));
            setStep("review");
            setNotice("Website analysis complete! Review your extracted profile below.");
          }
        })
        .catch(() => { });
    }, 2500);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [organizationId, isJobActive, organization?.name, syncBundle]);

  const candidate = websiteCandidate(analyzeUrl);
  const [touched, setTouched] = useState(false);
  const invalid = touched && Boolean(analyzeUrl.trim()) && !candidate;

  function submitWebsite(event) {
    event.preventDefault();
    if (!canEdit || submitting || !candidate || isJobActive) return;
    setError("");
    setNotice("");
    rememberWebsite(candidate);
    setAnalyzeUrl(candidate);
    setOrigin(event.currentTarget.firstElementChild.getBoundingClientRect());
    setStep(reduced ? "documents" : "transitioning");
  }

  const showDocuments = useCallback(() => {
    setStep((current) => current === "transitioning" ? "documents" : current);
  }, []);

  async function handleStartAnalysis(selection = confirmedDocuments.current) {
    if (!canEdit || starting.current || !candidate || isJobActive) return;
    // Reconfirm after reload instead of silently retrying without attachments.
    if (!selection) {
      setError("");
      setOrigin(null);
      setStep("documents");
      return;
    }
    confirmedDocuments.current = selection;
    starting.current = true;
    setError("");
    setNotice("");
    setStep("starting");
    setSubmitting(true);
    try {
      const data = await apiRequest("/business-profile/analyze", {
        method: "POST",
        headers: { "X-Organization-Id": organizationId },
        body: { websiteUrl: candidate, ...selection },
      });
      setAnalyzeUrl(candidate);
      setForm((f) => ({ ...f, websiteUrl: candidate }));
      rememberWebsite(null);
      setLatestJob(data.job);
      setStep("analyzing");
    } catch (err) {
      if (err.code === "DOCUMENT_EXPIRED") confirmedDocuments.current = null;
      setStep("startError");
      setError(err.message);
    } finally {
      starting.current = false;
      setSubmitting(false);
    }
  }

  async function handleSaveDraft(e, advanceToApprove = false) {
    if (e) e.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      const productsServices = form.productsServicesText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const data = await apiRequest("/business-profile", {
        method: "PUT",
        headers: { "X-Organization-Id": organizationId },
        body: {
          companyName: form.companyName.trim() || null,
          websiteUrl: form.websiteUrl.trim() || null,
          description: form.description.trim() || null,
          productsServices,
          valueProposition: form.valueProposition.trim() || null,
          targetCustomers: form.targetCustomers.trim() || null,
          targetGeography: form.targetGeography.trim() || null,
          preferredLanguage: form.preferredLanguage.trim() || "en",
          messagingTone: form.messagingTone.trim() || null,
          companyContext: form.companyContext.trim() || null,
        },
      });
      const updatedBundle = {
        profile: data.profile,
        latestAnalysisJob: latestJob,
        hasApprovedContext: Boolean(data.profile?.approvedSnapshot),
      };
      syncBundle(updatedBundle);
      setForm(profileToForm(data.profile, organization?.name));
      if (advanceToApprove) {
        setStep("approve");
      } else {
        setNotice("Draft saved.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApprove() {
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      const data = await apiRequest("/business-profile/approve", {
        method: "POST",
        headers: { "X-Organization-Id": organizationId },
      });
      syncBundle({
        profile: data.profile,
        latestAnalysisJob: latestJob,
        hasApprovedContext: true,
      });
      setStep("complete");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const moving = step === "transitioning";
  const initial = step === "welcome" || step === "website";
  if (initial || moving || ["documents", "starting", "startError"].includes(step)) {
    return (
      <div className="relative flex min-w-0 flex-1 flex-col">
        {(initial || moving) && (
          <div inert={moving} className={moving
            ? "absolute inset-0 flex opacity-0 transition-opacity duration-[190ms] ease-out motion-reduce:transition-none"
            : "flex flex-1 opacity-100"}>
            <section className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center py-10 text-center font-body -mt-[120px]">
              <img src={briefberryIcon} alt="Briefberry" className="mb-6 h-12 w-12 object-contain" />
              <h1 className="text-balance font-heading text-[28px] leading-tight tracking-[-0.035em] text-heading sm:text-[36px]">
                Let's get to know your business.
              </h1>
              <p className="text-body text-secondary">
                Share your website. We'll take it from here.
              </p>

              <form onSubmit={submitWebsite} noValidate className={moving ? "invisible mt-8 w-full max-w-[543px]" : "mt-8 w-full max-w-[543px]"}>
                <div className="flex items-center gap-2 rounded-2xl border border-strong bg-surface p-1.5 pl-3 shadow-field transition-colors focus-within:border-brand sm:pl-5">
                  <input
                    id="onb-website-url"
                    aria-label="Business website"
                    aria-invalid={invalid}
                    aria-describedby={invalid || error ? "onb-url-error" : undefined}
                    type="url"
                    autoComplete="url"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="go"
                    placeholder="https://yourwebsite.com"
                    value={analyzeUrl}
                    disabled={!canEdit || submitting}
                    onBlur={() => setTouched(true)}
                    onChange={(event) => {
                      setAnalyzeUrl(event.target.value);
                      setTouched(false);
                      setError("");
                    }}
                    className="h-10 min-w-0 flex-1 bg-transparent text-[14px] text-primary outline-none placeholder:text-[#757575]"
                  />
                  <button
                    type="submit"
                    disabled={!canEdit || submitting || !candidate}
                    aria-label="Analyze website"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-dark text-white transition-colors enabled:hover:bg-ink-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:text-white/60"
                  >
                    <ArrowUp aria-hidden="true" className="h-5 w-5" strokeWidth={2.4} />
                  </button>
                </div>
                {(invalid || error) && (
                  <p id="onb-url-error" role="alert" className="mt-3 text-caption text-[#9c1f2e]">
                    {error || "Enter a valid website, such as example.com."}
                  </p>
                )}
              </form>
              {/* <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setError("");
                  setStep("review");
                }}
                className="mt-4 py-2 text-sm font-medium text-muted underline-offset-4 hover:text-brand hover:underline focus-visible:outline-brand"
              >
                I don't have a website
              </button> */}
            </section>
          </div>
        )}
        {!initial && (
          <OnboardingConversation>
            <WebsiteMessage url={analyzeUrl} origin={origin} onArrival={showDocuments} />
            {step === "documents" && <DocumentDecision organizationId={organizationId} onConfirm={handleStartAnalysis} />}
            {step === "starting" && <p role="status" className="text-sm text-muted">Starting website analysis…</p>}
            {step === "startError" && (
              <div>
                <p role="alert" className="mb-3 text-sm text-[#9c1f2e]">{error}</p>
                <button type="button" autoFocus onClick={() => handleStartAnalysis()} className="rounded-lg bg-surface-dark px-4 py-2 text-sm text-white">
                  Retry analysis
                </button>
                <button type="button" onClick={() => {
                  rememberWebsite(null);
                  setError("");
                  setStep("website");
                }} className="ml-3 text-sm text-muted hover:text-primary">Change URL</button>
              </div>
            )}
          </OnboardingConversation>
        )}
      </div>
    );
  }

  const claims = Array.isArray(profile?.claims) ? profile.claims : [];
  const sources = Array.isArray(profile?.sources) ? profile.sources : [];
  const crawl = profile?.analysisMeta?.crawl || null;
  const intelligence = profile?.analysisMeta?.intelligence || null;
  const missingFields = [
    !form.description.trim() && "Description",
    !form.productsServicesText.trim() && "Products & services",
    !form.valueProposition.trim() && "Value proposition",
    !form.targetCustomers.trim() && "Target customers",
    !form.targetGeography.trim() && "Target geography",
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-[880px] space-y-5 font-body">
      <button
        type="button"
        onClick={() => onFinishToWorkspace("business-profile")}
        className="text-caption font-medium text-muted hover:text-primary"
      >
        Skip to workspace →
      </button>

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

      {/* STEP 3: Async Website Analysis Progress */}
      {step === "analyzing" && (
        <section className="break-words border border-default bg-surface p-4 sm:p-8">
          <h2 ref={analysisHeading} tabIndex={-1} className="font-heading text-[22px] font-semibold text-heading focus:outline-none">
            {latestJob?.status === "FAILED"
              ? "Website analysis could not complete"
              : "Analyzing your website..."}
          </h2>
          <p className="mt-1 text-caption text-muted">
            Target: <code>{latestJob?.websiteUrl || analyzeUrl}</code>
          </p>

          <div className="mt-6 border border-default bg-[#faf9fe] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-caption">
              <span className="font-semibold uppercase text-brand-strong">
                {latestJob?.status || "QUEUED"}
              </span>
              <span className="text-muted">
                {latestJob?.pagesFetched ?? 0} page(s) fetched
              </span>
            </div>
            <p className="mt-2.5 text-caption text-secondary">
              {latestJob?.status === "FAILED"
                ? latestJob.errorMessage || "An error occurred during analysis."
                : latestJob?.currentStep || "Queued for processing. You can navigate away and return anytime."}
            </p>
            {latestJob?.status === "QUEUED" && (
              <p className="mt-2 text-[12.5px] text-brand-strong">
                Waiting for background worker pickup. Ensure <code>npm run worker:dev</code> is running in <code>server/</code>.
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {latestJob?.status === "FAILED" && canEdit && (
              <button
                type="button"
                onClick={() => handleStartAnalysis()}
                disabled={submitting}
                className="bg-surface-dark px-5 py-2.5 text-ui font-medium text-on-dark hover:bg-ink-hover"
              >
                Retry analysis
              </button>
            )}
            <button
              type="button"
              onClick={() => setStep("review")}
              className="border border-default bg-white px-5 py-2.5 text-ui text-primary hover:border-strong"
            >
              Continue to manual review
            </button>
            <button
              type="button"
              disabled={isJobActive} onClick={() => setStep("website")}
              className="px-3 py-2.5 text-caption text-muted hover:text-primary"
            >
              Change URL
            </button>
          </div>
        </section>
      )}

      {/* STEP 4: Review & Edit Extracted Profile */}
      {step === "review" && (
        <section className="border border-default bg-surface p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-[22px] font-semibold text-heading">
                Review &amp; edit your business profile
              </h2>
              <p className="mt-1 text-caption text-muted">
                Verify every field before approving it as your workspace&apos;s AI context.
              </p>
            </div>
            <span className="bg-brand-soft px-2.5 py-1 text-badge font-semibold text-brand-strong">
              DRAFT
            </span>
          </div>

          {crawl && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border border-default bg-[#faf9fe] px-4 py-2.5 text-[12.5px] text-secondary">
              <span><strong>{crawl.discoveredCount ?? 0}</strong> discovered</span>
              <span>·</span>
              <span><strong>{crawl.fetchedCount ?? 0}</strong> fetched</span>
              <span>·</span>
              <span><strong className="text-brand-strong">{crawl.renderedCount ?? 0}</strong> JS-rendered</span>
              <span>·</span>
              <span><strong>{crawl.skippedCount ?? 0}</strong> skipped</span>
              {crawl.isSpaDetected && (
                <span className="ml-auto bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-strong">
                  SPA detected
                </span>
              )}
            </div>
          )}

          {missingFields.length > 0 && (
            <div className="mt-3 border border-[#f5dfa6] bg-[#fffaf0] px-4 py-2.5 text-[12.5px] text-[#7a4f00]">
              <strong>Needs confirmation:</strong> {missingFields.join(", ")}
            </div>
          )}

          <form onSubmit={(e) => handleSaveDraft(e, true)} className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="onb-review-name" className="mb-1 block text-[13px] font-medium text-primary">
                Company name
              </label>
              <input
                id="onb-review-name"
                type="text"
                value={form.companyName}
                onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
                className="w-full border border-default px-3.5 py-2 text-caption"
                required
              />
            </div>

            <div>
              <label htmlFor="onb-review-url" className="mb-1 block text-[13px] font-medium text-primary">
                Website URL
              </label>
              <input
                id="onb-review-url"
                type="text"
                value={form.websiteUrl}
                onChange={(e) => setForm((f) => ({ ...f, websiteUrl: e.target.value }))}
                placeholder="https://yourcompany.com"
                className="w-full border border-default px-3.5 py-2 text-caption"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="onb-review-desc" className="mb-1 block text-[13px] font-medium text-primary">
                Company description
              </label>
              <textarea
                id="onb-review-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full border border-default px-3.5 py-2 text-caption"
              />
            </div>

            <div>
              <label htmlFor="onb-review-products" className="mb-1 block text-[13px] font-medium text-primary">
                Products &amp; services (one per line)
              </label>
              <textarea
                id="onb-review-products"
                rows={3}
                value={form.productsServicesText}
                onChange={(e) => setForm((f) => ({ ...f, productsServicesText: e.target.value }))}
                className="w-full border border-default px-3.5 py-2 text-caption"
              />
            </div>

            <div>
              <label htmlFor="onb-review-value" className="mb-1 block text-[13px] font-medium text-primary">
                Value proposition
              </label>
              <textarea
                id="onb-review-value"
                rows={3}
                value={form.valueProposition}
                onChange={(e) => setForm((f) => ({ ...f, valueProposition: e.target.value }))}
                className="w-full border border-default px-3.5 py-2 text-caption"
              />
            </div>

            <div>
              <label htmlFor="onb-review-customers" className="mb-1 block text-[13px] font-medium text-primary">
                Target customers
              </label>
              <input
                id="onb-review-customers"
                type="text"
                value={form.targetCustomers}
                onChange={(e) => setForm((f) => ({ ...f, targetCustomers: e.target.value }))}
                className="w-full border border-default px-3.5 py-2 text-caption"
              />
            </div>

            <div>
              <label htmlFor="onb-review-geo" className="mb-1 block text-[13px] font-medium text-primary">
                Target geography
              </label>
              <input
                id="onb-review-geo"
                type="text"
                value={form.targetGeography}
                onChange={(e) => setForm((f) => ({ ...f, targetGeography: e.target.value }))}
                className="w-full border border-default px-3.5 py-2 text-caption"
              />
            </div>

            <div>
              <label htmlFor="onb-review-lang" className="mb-1 block text-[13px] font-medium text-primary">
                Preferred language
              </label>
              <input
                id="onb-review-lang"
                type="text"
                value={form.preferredLanguage}
                onChange={(e) => setForm((f) => ({ ...f, preferredLanguage: e.target.value }))}
                className="w-full border border-default px-3.5 py-2 text-caption"
              />
            </div>

            <div>
              <label htmlFor="onb-review-tone" className="mb-1 block text-[13px] font-medium text-primary">
                Messaging tone
              </label>
              <input
                id="onb-review-tone"
                type="text"
                value={form.messagingTone}
                onChange={(e) => setForm((f) => ({ ...f, messagingTone: e.target.value }))}
                placeholder="Direct, consultative, professional"
                className="w-full border border-default px-3.5 py-2 text-caption"
              />
            </div>

            {(intelligence?.industriesServed?.length > 0 || intelligence?.productFeatures?.length > 0) && (
              <div className="md:col-span-2 grid grid-cols-1 gap-3 border border-default bg-surface p-4 text-[12.5px] sm:grid-cols-2">
                {intelligence.productFeatures?.length > 0 && (
                  <div>
                    <div className="text-[11px] font-semibold uppercase text-muted">Key features</div>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-primary">
                      {intelligence.productFeatures.slice(0, 6).map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {intelligence.industriesServed?.length > 0 && (
                  <div>
                    <div className="text-[11px] font-semibold uppercase text-muted">Industries served</div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {intelligence.industriesServed.slice(0, 8).map((item) => (
                        <span key={item} className="bg-brand-soft px-2 py-0.5 text-[11.5px] text-brand-strong">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {claims.length > 0 && (
              <div className="md:col-span-2 border border-default bg-[#faf9fe] p-4">
                <div className="mb-2 text-[13px] font-semibold text-heading">
                  Extracted Claims &amp; Evidence ({claims.length})
                </div>
                <div className="space-y-2">
                  {claims.map((claim, idx) => (
                    <div key={`${claim.field}-${idx}`} className="text-[12.5px]">
                      <span className="font-semibold text-heading">{claim.field}:</span>{" "}
                      <span>{claim.value}</span>{" "}
                      <span className={`ml-1 px-1.5 py-0.5 text-[11px] font-semibold ${CLAIM_BADGE[claim.sourceType] || CLAIM_BADGE.UNKNOWN}`}>
                        {claim.sourceType}
                      </span>
                      {claim.confidence && (
                        <span className={`ml-1 px-1.5 py-0.5 text-[11px] font-semibold ${CONFIDENCE_BADGE[claim.confidence] || CONFIDENCE_BADGE.MEDIUM}`}>
                          {claim.confidence}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2 md:col-span-2">
              <button
                type="submit"
                disabled={submitting || !canEdit}
                className="bg-surface-dark px-6 py-2.5 text-ui font-medium text-on-dark hover:bg-ink-hover disabled:opacity-60"
              >
                {submitting ? "Saving..." : "Save & continue to approve →"}
              </button>
              <button
                type="button"
                onClick={(e) => handleSaveDraft(e, false)}
                disabled={submitting || !canEdit}
                className="border border-default bg-white px-5 py-2.5 text-ui text-primary hover:border-strong"
              >
                Save draft
              </button>
            </div>
          </form>
        </section>
      )}

      {/* STEP 5: Approve Profile */}
      {step === "approve" && (
        <section className="border border-default bg-surface p-8">
          <h2 className="font-heading text-[22px] font-semibold text-heading">
            Approve your business profile
          </h2>
          <p className="mt-1 text-caption text-muted">
            Once approved, this snapshot becomes the official AI context for ICP suggestions and outreach personalization. Future website scans will never overwrite it silently.
          </p>

          <dl className="mt-5 grid grid-cols-1 gap-4 border border-default bg-[#faf9fe] p-5 text-caption sm:grid-cols-2">
            <div>
              <dt className="text-muted">Company</dt>
              <dd className="font-semibold text-heading">{profile?.companyName || form.companyName || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">Website</dt>
              <dd className="font-medium text-brand break-all">{profile?.websiteUrl || form.websiteUrl || "—"}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-muted">Description</dt>
              <dd className="text-primary">{profile?.description || form.description || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">Value proposition</dt>
              <dd className="text-primary">{profile?.valueProposition || form.valueProposition || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">Target customers</dt>
              <dd className="text-primary">{profile?.targetCustomers || form.targetCustomers || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">Sources attached</dt>
              <dd className="font-medium text-heading">{sources.length} page(s)</dd>
            </div>
            <div>
              <dt className="text-muted">Claims tracked</dt>
              <dd className="font-medium text-heading">{claims.length} claim(s)</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {canApprove ? (
              <button
                type="button"
                onClick={handleApprove}
                disabled={submitting}
                className="bg-brand px-6 py-3 text-ui font-medium text-on-brand hover:bg-brand-hover disabled:opacity-60"
              >
                {submitting ? "Approving..." : "Approve business profile"}
              </button>
            ) : (
              <p className="text-caption text-[#9c1f2e]">
                Only an Owner or Admin can approve the business profile.
              </p>
            )}
            <button
              type="button"
              onClick={() => setStep("review")}
              className="border border-default bg-white px-5 py-3 text-ui text-primary hover:border-strong"
            >
              ← Back to edit
            </button>
          </div>
        </section>
      )}

      {/* STEP 6: Complete → Continue to ICP Builder */}
      {step === "complete" && (
        <section className="border border-default bg-surface p-8 text-center">
          <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center bg-[#e8f8f0] text-[#12693e]">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="font-heading text-[26px] font-semibold text-heading">
            Business profile approved!
          </h2>
          <p className="mx-auto mt-2 max-w-[520px] text-body text-secondary">
            <strong>{profile?.companyName || organization?.name}</strong> is now saved as the approved AI context (v{profile?.version}). You&apos;re ready to define your Ideal Customer Profile.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onFinishToWorkspace("dashboard")}
              className="bg-surface-dark px-6 py-3 text-ui font-medium text-on-dark hover:bg-ink-hover"
            >
              Go to Dashboard →
            </button>
            <button
              type="button"
              onClick={() => onFinishToWorkspace("icps")}
              className="border border-default bg-white px-5 py-3 text-ui text-primary hover:border-strong"
            >
              Manage ICPs
            </button>
            <button
              type="button"
              onClick={() => onFinishToWorkspace("business-profile")}
              className="border border-default bg-white px-5 py-3 text-ui text-primary hover:border-strong"
            >
              View Business Profile
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

export default OnboardingFlow;
