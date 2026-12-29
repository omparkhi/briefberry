import crypto from "node:crypto";
import logger from "../../config/logger.js";
import { AppError } from "../../middleware/errorHandler.js";
import { checkRedisHealth } from "../../config/redis.js";
import { enqueueWebsiteAnalysisJob } from "../../queues/websiteAnalysis.queue.js";
import { recordAuditEvent } from "../audit/audit.service.js";
import { validateAndNormalizeWebsiteUrl, safeFetchPublicPage } from "./urlSafety.js";
import { extractReadableContent } from "./htmlExtractor.js";
import { crawlWebsite } from "./crawler.js";
import { readDocuments } from "./documents.js";
import env from "../../config/env.js";
import { generateStructuredBusinessProfile } from "../ai/ai.gateway.js";
import {
  findBusinessProfileByOrg,
  findLatestAnalysisJobByOrg,
  findActiveAnalysisJobByKey,
  createAnalysisJob,
  updateAnalysisJob,
  upsertDraftFromAnalysis,
  updateBusinessProfileFields,
  approveBusinessProfileTx,
} from "./businessProfile.repository.js";

const bpLogger = logger.child({ component: "business-profile-job" });

export async function getBusinessProfileBundle(organizationId) {
  const [profile, latestAnalysisJob] = await Promise.all([
    findBusinessProfileByOrg(organizationId),
    findLatestAnalysisJobByOrg(organizationId),
  ]);

  return {
    profile,
    latestAnalysisJob,
    hasApprovedContext: Boolean(profile?.approvedSnapshot),
  };
}

export async function getApprovedBusinessContext(organizationId) {
  const profile = await findBusinessProfileByOrg(organizationId);
  if (!profile || !profile.approvedSnapshot) {
    throw new AppError(
      "Business profile must be approved before it can be used as default AI context",
      409,
      "BUSINESS_PROFILE_NOT_APPROVED"
    );
  }
  return profile.approvedSnapshot;
}

export async function startWebsiteAnalysis({
  organizationId,
  documentIds = [],
  acceptedPartialIds = [],
  websiteUrl,
  actorUserId,
  requestId = null,
  ipAddress = null,
}) {
  const parsed = validateAndNormalizeWebsiteUrl(websiteUrl);
  const normalizedUrl = parsed.toString();
  const documents = await readDocuments(organizationId, actorUserId, documentIds);
  if (documents.some((d, i) => (d.truncated || d.issues?.length) && !acceptedPartialIds.includes(documentIds[i]))) {
    throw new AppError("Review and accept partially extracted documents first.", 409, "PARTIAL_DOCUMENT");
  }
  const documentKey = documentIds.length ? ":" + [...documentIds].sort().join(":") : "";
  const idempotencyKey = crypto
    .createHash("sha256")
    .update(`${organizationId}:${normalizedUrl}${documentKey}`)
    .digest("hex")
    .slice(0, 32);

  const activeJob = await findActiveAnalysisJobByKey(organizationId, idempotencyKey);
  if (activeJob) {
    return { job: activeJob, deduplicated: true };
  }

  const redis = await checkRedisHealth();
  if (!redis.connected) {
    throw new AppError(
      "Background job queue is unavailable. Please ensure Redis is running.",
      503,
      "REDIS_UNAVAILABLE"
    );
  }

  const jobRecord = await createAnalysisJob({
    organizationId,
    websiteUrl: normalizedUrl,
    normalizedUrl,
    status: "QUEUED",
    progress: 5,
    currentStep: "Queued for multi-page website analysis",
    idempotencyKey,
    requestedByUserId: actorUserId,
  });

  try {
    const enqueued = await enqueueWebsiteAnalysisJob({
      documentIds,
      analysisJobId: jobRecord.id,
      organizationId,
      websiteUrl: normalizedUrl,
      requestedByUserId: actorUserId,
      idempotencyKey,
    });

    const updatedJob = await updateAnalysisJob(jobRecord.id, {
      bullmqJobId: enqueued.bullmqJobId,
    });

    await recordAuditEvent({
      organizationId,
      actorUserId,
      action: "business_profile.analysis_queued",
      resourceType: "website_analysis_job",
      resourceId: jobRecord.id,
      requestId,
      ipAddress,
      metadata: { websiteUrl: normalizedUrl },
    });

    return { job: updatedJob, deduplicated: false };
  } catch (err) {
    await updateAnalysisJob(jobRecord.id, {
      status: "FAILED",
      progress: 0,
      errorCode: "QUEUE_ENQUEUE_FAILED",
      errorMessage: "Failed to enqueue website analysis job",
      finishedAt: new Date(),
    });
    throw err;
  }
}

/**
 * Worker execution logic — adaptive multi-page crawl + Sarvam v2 structured intelligence.
 */
export async function executeWebsiteAnalysisJob({
  analysisJobId,
  documentIds = [],
  requestedByUserId,
  organizationId,
  websiteUrl,
  bullmqJobId = null,
  crawlFn = crawlWebsite,
  fetchPageFn = safeFetchPublicPage,
  extractFn = extractReadableContent,
  generateProfileFn = generateStructuredBusinessProfile,
  onProgress = () => {},
}) {
  const jobLog = bpLogger.child({ analysisJobId, organizationId, bullmqJobId });

  const report = async (progress, currentStep, extra = {}) => {
    await updateAnalysisJob(analysisJobId, {
      progress,
      currentStep,
      ...extra,
    });
    await onProgress(progress);
  };

  try {
    await report(10, "Validating website URL & checking robots.txt", {
      status: "PROCESSING",
      startedAt: new Date(),
      errorCode: null,
      errorMessage: null,
    });

    const validatedUrl = validateAndNormalizeWebsiteUrl(websiteUrl).toString();
    const documents = await readDocuments(organizationId, requestedByUserId, documentIds);
    jobLog.info({ websiteUrl: validatedUrl }, "Multi-page website crawl started");

    const crawlResult = await crawlFn(validatedUrl, {
      fetchPageFn,
      extractFn,
      onProgress: async (pct, stats) => {
        await report(
          pct,
          `Crawled ${stats.pagesFetched} page(s) (${stats.pagesDiscovered} discovered, ${stats.pagesRendered} JS-rendered)`,
          { pagesFetched: stats.pagesFetched }
        );
      },
    });

    if (!crawlResult.pages || crawlResult.pages.length === 0) {
      throw new AppError(
        "No readable content could be extracted from the public website",
        502,
        "EMPTY_WEBSITE_CONTENT"
      );
    }

    const totalChars = crawlResult.pages.reduce(
      (sum, p) => sum + String(p.text || "").length,
      0
    );

    await report(65, `Analyzing ${crawlResult.pages.length} page(s) with Sarvam AI`, {
      pagesFetched: crawlResult.pages.length,
    });

    jobLog.info(
      {
        pagesExtracted: crawlResult.pages.length,
        pagesDiscovered: crawlResult.discoveredPages.length,
        pagesRendered: crawlResult.renderedPages,
        pagesSkipped: crawlResult.skippedPages.length,
        extractedChars: totalChars,
        robotsStatus: crawlResult.robotsStatus,
        isSpaDetected: crawlResult.isSpaDetected,
        sourceUrls: crawlResult.pages.map((p) => p.sourceUrl),
      },
      "Pages extracted — starting Sarvam AI request"
    );

    const parts = [];
    const size = env.AI_CHUNK_MAX_CHARS - 500;
    for (const doc of documents) {
      const pages = doc.pages ?? [{ start: 0, length: doc.text.length }];
      for (const { page, start, length } of pages) {
        for (let offset = start; offset < start + length; offset += size) {
          parts.push({ ...doc, pageNumbers: page ? [page] : undefined,
            text: doc.text.slice(offset, Math.min(start + length, offset + size)) });
        }
      }
    }
    const { profile: generatedProfile, meta: aiMeta } = await generateProfileFn({
      pages: [...crawlResult.pages, ...parts],
    });

    const analysisMeta = {
      ...aiMeta,
      documents: documents.map(({ title, sourceUrl, pages, issues, truncated, ocrPages }) =>
        ({ title, sourceUrl, pages, issues, truncated, ocrPages })),
      crawl: {
        robotsStatus: crawlResult.robotsStatus,
        isSpaDetected: crawlResult.isSpaDetected,
        discoveredCount: crawlResult.discoveredPages.length,
        fetchedCount: crawlResult.fetchedPages.length,
        renderedCount: crawlResult.renderedPages,
        skippedCount: crawlResult.skippedPages.length,
        failedCount: crawlResult.failedPages.length,
        fetchedPages: crawlResult.fetchedPages,
        skippedPages: crawlResult.skippedPages.slice(0, 30),
        failedPages: crawlResult.failedPages.slice(0, 15),
      },
      intelligence: {
        productFeatures: generatedProfile.productFeatures || [],
        problemsSolved: generatedProfile.problemsSolved || [],
        industriesServed: generatedProfile.industriesServed || [],
        buyerPersonas: generatedProfile.buyerPersonas || [],
        businessModel: generatedProfile.businessModel || null,
        differentiators: generatedProfile.differentiators || [],
      },
    };

    jobLog.info(
      {
        provider: aiMeta.provider,
        model: aiMeta.model,
        promptVersion: aiMeta.promptVersion,
        latencyMs: aiMeta.latencyMs,
        usage: aiMeta.usage,
        chunkCount: aiMeta.chunkCount,
      },
      "Sarvam AI response received"
    );

    await report(88, "Saving draft profile and source evidence");

    const finalUrl = crawlResult.pages[0]?.sourceUrl || validatedUrl;
    const savedProfile = await upsertDraftFromAnalysis({
      organizationId,
      websiteUrl: finalUrl,
      generatedProfile,
      pages: [...crawlResult.pages, ...documents],
      analysisMeta,
      analysisJobId,
    });

    await updateAnalysisJob(analysisJobId, {
      status: "COMPLETED",
      progress: 100,
      currentStep: `Completed — ${crawlResult.pages.length} page(s) analyzed (${crawlResult.renderedPages} JS-rendered)`,
      pagesFetched: crawlResult.pages.length,
      profileId: savedProfile.id,
      finishedAt: new Date(),
    });

    await recordAuditEvent({
      organizationId,
      action: "business_profile.analysis_completed",
      resourceType: "business_profile",
      resourceId: savedProfile.id,
      metadata: {
        analysisJobId,
        pagesFetched: crawlResult.pages.length,
        pagesRendered: crawlResult.renderedPages,
        provider: aiMeta.provider,
        model: aiMeta.model,
        promptVersion: aiMeta.promptVersion,
      },
    });

    return { profile: savedProfile, pagesFetched: crawlResult.pages.length, analysisMeta };
  } catch (err) {
    const safeCode = err instanceof AppError ? err.code : "ANALYSIS_FAILED";
    const safeMessage =
      err instanceof AppError
        ? err.message
        : "Website analysis failed unexpectedly";

    await updateAnalysisJob(analysisJobId, {
      status: "FAILED",
      currentStep: "Analysis failed",
      errorCode: safeCode,
      errorMessage: safeMessage,
      finishedAt: new Date(),
    });

    await recordAuditEvent({
      organizationId,
      action: "business_profile.analysis_failed",
      resourceType: "website_analysis_job",
      resourceId: analysisJobId,
      metadata: { errorCode: safeCode },
    });

    throw err;
  }
}

export async function saveBusinessProfileEdits({
  organizationId,
  actorUserId,
  data,
  requestId = null,
  ipAddress = null,
}) {
  const updated = await updateBusinessProfileFields({
    organizationId,
    data,
    actorUserId,
  });

  await recordAuditEvent({
    organizationId,
    actorUserId,
    action: "business_profile.updated",
    resourceType: "business_profile",
    resourceId: updated.id,
    requestId,
    ipAddress,
    metadata: { version: updated.version, updatedFields: Object.keys(data) },
  });

  return findBusinessProfileByOrg(organizationId);
}

export async function approveBusinessProfile({
  organizationId,
  actorUserId,
  requestId = null,
  ipAddress = null,
}) {
  const approved = await approveBusinessProfileTx({
    organizationId,
    actorUserId,
  });

  if (!approved) {
    throw new AppError(
      "Create or analyze a business profile before approving",
      404,
      "BUSINESS_PROFILE_NOT_FOUND"
    );
  }

  await recordAuditEvent({
    organizationId,
    actorUserId,
    action: "business_profile.approved",
    resourceType: "business_profile",
    resourceId: approved.id,
    requestId,
    ipAddress,
    metadata: { version: approved.version },
  });

  return approved;
}
