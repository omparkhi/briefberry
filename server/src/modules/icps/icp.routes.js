import { Router } from "express";
import { z } from "zod";
import { AppError } from "../../middleware/errorHandler.js";
import { requireAuth } from "../auth/auth.middleware.js";
import {
  requireOrganizationMembership,
  requirePermission,
} from "../permissions/permission.middleware.js";
import { PERMISSIONS } from "../permissions/permissions.js";
import {
  createIcp,
  listIcps,
  getIcp,
  updateIcp,
  activateIcp,
  archiveIcpProfile,
  listIcpVersions,
  getIcpVersion,
  suggestIcpsForOrganization,
} from "./icp.service.js";

const router = Router();

const stringList = (maxItems = 50, maxLen = 160) =>
  z.array(z.string().trim().min(1).max(maxLen)).max(maxItems);

const uuidSchema = z.string().uuid("Must be a valid UUID");

const createIcpSchema = z.object({
  name: z.string().trim().min(1, "ICP name is required").max(160),
  description: z.string().trim().max(1000).nullable().optional(),
  businessProfileId: z.string().uuid().nullable().optional(),
  origin: z.enum(["MANUAL", "AI_SUGGESTED"]).optional(),
  industries: stringList().optional(),
  geographies: stringList().optional(),
  companySizes: stringList(30, 80).optional(),
  jobTitles: stringList().optional(),
  departments: stringList(30, 100).optional(),
  seniorities: stringList(20, 60).optional(),
  keywords: stringList(60, 120).optional(),
  exclusions: stringList(60, 160).optional(),
  signals: stringList(40, 160).optional(),
  evidence: z.array(z.record(z.string(), z.unknown())).max(40).optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
  changeNote: z.string().trim().max(300).optional(),
});

const updateIcpSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  industries: stringList().optional(),
  geographies: stringList().optional(),
  companySizes: stringList(30, 80).optional(),
  jobTitles: stringList().optional(),
  departments: stringList(30, 100).optional(),
  seniorities: stringList(20, 60).optional(),
  keywords: stringList(60, 120).optional(),
  exclusions: stringList(60, 160).optional(),
  signals: stringList(40, 160).optional(),
  evidence: z.array(z.record(z.string(), z.unknown())).max(40).optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
  changeNote: z.string().trim().max(300).optional(),
});

const activateIcpSchema = z.object({
  versionId: uuidSchema,
});

const suggestIcpsSchema = z.object({
  maxSuggestions: z.number().int().min(1).max(5).default(4),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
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

// All ICP endpoints require authentication & verified organization membership
router.use(requireAuth, requireOrganizationMembership);

// POST /api/v1/icps/suggest (must stay above /:id routes)
router.post("/suggest", requirePermission(PERMISSIONS.ICP_CREATE), async (req, res, next) => {
  try {
    const { maxSuggestions } = parseOrThrow(suggestIcpsSchema, req.body);
    const result = await suggestIcpsForOrganization({
      organizationId: req.tenantScope.organizationId,
      actorUserId: req.user.id,
      maxSuggestions,
      requestId: req.id,
      ipAddress: req.ip,
    });
    return res.status(201).json({
      success: true,
      ...result,
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/icps
router.post("/", requirePermission(PERMISSIONS.ICP_CREATE), async (req, res, next) => {
  try {
    const data = parseOrThrow(createIcpSchema, req.body);
    const { icp, version } = await createIcp({
      organizationId: req.tenantScope.organizationId,
      data,
      actorUserId: req.user.id,
      requestId: req.id,
      ipAddress: req.ip,
    });
    return res.status(201).json({ success: true, icp, version, requestId: req.id });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/icps
router.get("/", requirePermission(PERMISSIONS.ICP_VIEW), async (req, res, next) => {
  try {
    const query = parseOrThrow(paginationSchema, req.query);
    const result = await listIcps({
      organizationId: req.tenantScope.organizationId,
      status: query.status ?? null,
      page: query.page,
      limit: query.limit,
    });
    return res.status(200).json({ success: true, ...result, requestId: req.id });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/icps/:id
router.get("/:id", requirePermission(PERMISSIONS.ICP_VIEW), async (req, res, next) => {
  try {
    const id = parseOrThrow(uuidSchema, req.params.id);
    const icp = await getIcp({ id, organizationId: req.tenantScope.organizationId });
    return res.status(200).json({ success: true, icp, requestId: req.id });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/v1/icps/:id
router.put("/:id", requirePermission(PERMISSIONS.ICP_UPDATE), async (req, res, next) => {
  try {
    const id = parseOrThrow(uuidSchema, req.params.id);
    const { changeNote, ...data } = parseOrThrow(updateIcpSchema, req.body);
    const result = await updateIcp({
      id,
      organizationId: req.tenantScope.organizationId,
      data,
      changeNote: changeNote ?? null,
      actorUserId: req.user.id,
      requestId: req.id,
      ipAddress: req.ip,
    });
    return res.status(200).json({
      success: true,
      icp: result.icp,
      version: result.version,
      unchanged: result.unchanged,
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/icps/:id/activate
router.post(
  "/:id/activate",
  requirePermission(PERMISSIONS.ICP_ACTIVATE),
  async (req, res, next) => {
    try {
      const id = parseOrThrow(uuidSchema, req.params.id);
      const { versionId } = parseOrThrow(activateIcpSchema, req.body);
      const { icp, version } = await activateIcp({
        id,
        versionId,
        organizationId: req.tenantScope.organizationId,
        actorUserId: req.user.id,
        requestId: req.id,
        ipAddress: req.ip,
      });
      return res.status(200).json({ success: true, icp, version, requestId: req.id });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/v1/icps/:id/archive
router.post(
  "/:id/archive",
  requirePermission(PERMISSIONS.ICP_ARCHIVE),
  async (req, res, next) => {
    try {
      const id = parseOrThrow(uuidSchema, req.params.id);
      const icp = await archiveIcpProfile({
        id,
        organizationId: req.tenantScope.organizationId,
        actorUserId: req.user.id,
        requestId: req.id,
        ipAddress: req.ip,
      });
      return res.status(200).json({ success: true, icp, requestId: req.id });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/icps/:id/versions
router.get(
  "/:id/versions",
  requirePermission(PERMISSIONS.ICP_VIEW),
  async (req, res, next) => {
    try {
      const icpProfileId = parseOrThrow(uuidSchema, req.params.id);
      const query = parseOrThrow(paginationSchema, req.query);
      const result = await listIcpVersions({
        icpProfileId,
        organizationId: req.tenantScope.organizationId,
        page: query.page,
        limit: query.limit,
      });
      return res.status(200).json({ success: true, ...result, requestId: req.id });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/icps/:id/versions/:versionId
router.get(
  "/:id/versions/:versionId",
  requirePermission(PERMISSIONS.ICP_VIEW),
  async (req, res, next) => {
    try {
      const icpProfileId = parseOrThrow(uuidSchema, req.params.id);
      const versionId = parseOrThrow(uuidSchema, req.params.versionId);
      const version = await getIcpVersion({
        icpProfileId,
        versionId,
        organizationId: req.tenantScope.organizationId,
      });
      return res.status(200).json({ success: true, version, requestId: req.id });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
