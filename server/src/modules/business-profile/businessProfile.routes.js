import { Router, raw } from "express";
import { rateLimit } from "express-rate-limit";
import { stageDocument } from "./documents.js";
import { z } from "zod";
import { AppError } from "../../middleware/errorHandler.js";
import { requireAuth } from "../auth/auth.middleware.js";
import {
  requireOrganizationMembership,
  requirePermission,
} from "../permissions/permission.middleware.js";
import { PERMISSIONS } from "../permissions/permissions.js";
import {
  getBusinessProfileBundle,
  getApprovedBusinessContext,
  startWebsiteAnalysis,
  saveBusinessProfileEdits,
  approveBusinessProfile,
} from "./businessProfile.service.js";
import { validateAndNormalizeWebsiteUrl } from "./urlSafety.js";

const router = Router();

const analyzeSchema = z.object({
  websiteUrl: z.string().trim().min(1, "Website URL is required").max(2048),
  documentIds: z.array(z.string().regex(/^[a-f0-9]{64}$/)).max(5)
    .refine((ids) => new Set(ids).size === ids.length, "Remove duplicate documents").default([]),
  acceptedPartialIds: z.array(z.string().regex(/^[a-f0-9]{64}$/)).max(5).default([]),
});

const claimUpdateSchema = z.object({
  field: z.string().trim().min(1).max(100),
  value: z.string().trim().min(1).max(1000),
  sourceType: z.enum(["SOURCE", "INFERRED", "UNKNOWN", "USER_CONFIRMED"]),
  confidence: z.enum(["HIGH", "MEDIUM", "LOW"]).optional(),
  sourceUrl: z.string().url().nullable().optional(),
  evidence: z.string().max(600).nullable().optional(),
  flaggedUnsupported: z.boolean().optional(),
  userConfirmed: z.boolean().optional(),
  confirmedAt: z.string().nullable().optional(),
  confirmedByUserId: z.string().nullable().optional(),
  originalAiValue: z.string().max(1000).nullable().optional(),
  originalAiSourceType: z.enum(["SOURCE", "INFERRED", "UNKNOWN"]).nullable().optional(),
});

const updateProfileSchema = z.object({
  companyName: z.string().trim().max(200).nullable().optional(),
  websiteUrl: z.string().trim().max(2048).nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  productsServices: z.array(z.string().trim().min(1).max(200)).max(25).optional(),
  productFeatures: z.array(z.string().trim().min(1).max(240)).max(30).optional(),
  buyerPersonas: z.array(z.string().trim().min(1).max(240)).max(20).optional(),
  problemsSolved: z.array(z.string().trim().min(1).max(240)).max(25).optional(),
  differentiators: z.array(z.string().trim().min(1).max(240)).max(25).optional(),
  industriesServed: z.array(z.string().trim().min(1).max(240)).max(25).optional(),
  businessModel: z.string().trim().max(400).nullable().optional(),
  valueProposition: z.string().trim().max(1000).nullable().optional(),
  targetCustomers: z.string().trim().max(1000).nullable().optional(),
  targetGeography: z.string().trim().max(500).nullable().optional(),
  preferredLanguage: z.string().trim().min(2).max(16).optional(),
  messagingTone: z.string().trim().max(200).nullable().optional(),
  companyContext: z.string().trim().max(4000).nullable().optional(),
  claims: z.array(claimUpdateSchema).max(50).optional(),
});

function parseOrThrow(schema, payload) {
  const result = schema.safeParse(payload ?? {});
  if (!result.success) {
    const message = result.error.issues
      .map((i) => `${i.path.join(".") || "body"}: ${i.message}`)
      .join("; ");
    throw new AppError(message, 400, "VALIDATION_ERROR");
  }
  return result.data;
}

// All business-profile endpoints require authentication & verified organization membership
router.use(requireAuth, requireOrganizationMembership);

router.post(
  "/documents",
  requirePermission(PERMISSIONS.BUSINESS_PROFILE_EDIT),
  rateLimit({ windowMs: 60000, limit: 15, keyGenerator: (req) => req.user.id }),
  raw({ type: "application/octet-stream", limit: "5mb", inflate: false }),
  async (req, res) => {
    if (!Buffer.isBuffer(req.body)) throw new AppError("Expected a binary document.", 415, "INVALID_DOCUMENT");
    let name;
    try {
      name = decodeURIComponent(req.get("X-File-Name") || "");
    } catch {
      throw new AppError("Invalid file name.", 400, "INVALID_DOCUMENT");
    }
    const previous = parseOrThrow(z.array(z.string().regex(/^[a-f0-9]{64}$/)).max(4),
      req.get("X-Document-Ids")?.split(",") || []);
    const controller = new AbortController();
    res.once("close", () => { if (!res.writableEnded) controller.abort(); });
    const streaming = req.get("Accept") === "application/x-ndjson";
    const onScan = (page) => {
      if (!streaming || res.destroyed) return;
      if (!res.headersSent) res.status(200).type("application/x-ndjson");
      res.write(JSON.stringify({ readingPage: page }) + "\n");
    };
    try {
      const document = await stageDocument(req.tenantScope.organizationId, req.user.id, name, req.body,
        { previous, signal: controller.signal, onScan });
      if (res.headersSent) res.end(JSON.stringify({ success: true, document }) + "\n");
      else res.status(201).json({ success: true, document });
    } catch (err) {
      if (res.destroyed) return;
      if (!res.headersSent) throw err;
      res.end(JSON.stringify({ error: { message: err.isOperational ? err.message : "Processing failed. Please retry." } }) + "\n");
    }
  }
);

// POST /api/v1/business-profile/analyze
router.post(
  "/analyze",
  requirePermission(PERMISSIONS.BUSINESS_PROFILE_EDIT),
  async (req, res, next) => {
    try {
      const data = parseOrThrow(analyzeSchema, req.body);
      const { job, deduplicated } = await startWebsiteAnalysis({
        organizationId: req.tenantScope.organizationId,
        websiteUrl: data.websiteUrl,
        documentIds: data.documentIds,
        acceptedPartialIds: data.acceptedPartialIds,
        actorUserId: req.user.id,
        requestId: req.id,
        ipAddress: req.ip,
      });

      return res.status(202).json({
        success: true,
        deduplicated,
        job,
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/business-profile
router.get(
  "/",
  requirePermission(PERMISSIONS.BUSINESS_PROFILE_READ),
  async (req, res, next) => {
    try {
      const bundle = await getBusinessProfileBundle(req.tenantScope.organizationId);
      return res.status(200).json({
        success: true,
        ...bundle,
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/business-profile/approved-context
router.get(
  "/approved-context",
  requirePermission(PERMISSIONS.BUSINESS_PROFILE_READ),
  async (req, res, next) => {
    try {
      const context = await getApprovedBusinessContext(req.tenantScope.organizationId);
      return res.status(200).json({
        success: true,
        context,
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/v1/business-profile
router.put(
  "/",
  requirePermission(PERMISSIONS.BUSINESS_PROFILE_EDIT),
  async (req, res, next) => {
    try {
      const data = parseOrThrow(updateProfileSchema, req.body);
      if (data.websiteUrl) {
        data.websiteUrl = validateAndNormalizeWebsiteUrl(data.websiteUrl).toString();
      }

      const profile = await saveBusinessProfileEdits({
        organizationId: req.tenantScope.organizationId,
        actorUserId: req.user.id,
        data,
        requestId: req.id,
        ipAddress: req.ip,
      });

      return res.status(200).json({
        success: true,
        profile,
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/v1/business-profile/approve
router.post(
  "/approve",
  requirePermission(PERMISSIONS.BUSINESS_PROFILE_APPROVE),
  async (req, res, next) => {
    try {
      const profile = await approveBusinessProfile({
        organizationId: req.tenantScope.organizationId,
        actorUserId: req.user.id,
        requestId: req.id,
        ipAddress: req.ip,
      });

      return res.status(200).json({
        success: true,
        profile,
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
