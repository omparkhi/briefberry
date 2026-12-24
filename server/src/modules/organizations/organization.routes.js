import { Router } from "express";
import { z } from "zod";
import { AppError } from "../../middleware/errorHandler.js";
import { requireAuth } from "../auth/auth.middleware.js";
import {
  requireOrganizationMembership,
  requirePermission,
} from "../permissions/permission.middleware.js";
import { PERMISSIONS } from "../permissions/permissions.js";
import { getOrganizationAuditLogs } from "../audit/audit.service.js";
import {
  listUserOrganizations,
  createOrganization,
  updateOrganization,
} from "./organization.service.js";
import {
  listOrganizationMembers,
  changeMemberRole,
  removeOrganizationMember,
} from "../memberships/membership.service.js";
import {
  createInvitation,
  listOrganizationInvitations,
  revokeInvitation,
} from "../invitations/invitation.service.js";

const router = Router();

const createOrgSchema = z.object({
  name: z.string().trim().min(2, "Workspace name must be at least 2 characters").max(120),
  timezone: z.string().trim().min(1).max(64).optional(),
  locale: z.string().trim().min(2).max(16).optional(),
});

const updateOrgSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
  locale: z.string().trim().min(2).max(16).optional(),
  preferences: z.record(z.string(), z.unknown()).optional(),
});

const createInvitationSchema = z.object({
  email: z.string().trim().email("Valid email address is required").max(255),
  role: z.enum(["OWNER", "ADMIN", "MANAGER", "MEMBER"]).default("MEMBER"),
});

const updateMemberRoleSchema = z.object({
  role: z.enum(["OWNER", "ADMIN", "MANAGER", "MEMBER"]),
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

// All organization routes require authentication
router.use(requireAuth);

// GET /api/v1/organizations — list workspaces the user belongs to
router.get("/", async (req, res, next) => {
  try {
    const organizations = await listUserOrganizations(req.user.id);
    return res.status(200).json({
      success: true,
      organizations,
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/organizations — create workspace + OWNER membership
router.post("/", async (req, res, next) => {
  try {
    const data = parseOrThrow(createOrgSchema, req.body);
    const organization = await createOrganization({
      ...data,
      ownerUserId: req.user.id,
      requestId: req.id,
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      organization,
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/organizations/:organizationId
router.get(
  "/:organizationId",
  requireOrganizationMembership,
  requirePermission(PERMISSIONS.ORG_READ),
  (req, res) => {
    return res.status(200).json({
      success: true,
      organization: {
        ...req.organization,
        role: req.membership.role,
        membershipId: req.membership.id,
      },
      requestId: req.id,
    });
  }
);

// PATCH /api/v1/organizations/:organizationId
router.patch(
  "/:organizationId",
  requireOrganizationMembership,
  requirePermission(PERMISSIONS.ORG_UPDATE),
  async (req, res, next) => {
    try {
      const data = parseOrThrow(updateOrgSchema, req.body);
      const organization = await updateOrganization({
        organizationId: req.tenantScope.organizationId,
        actorUserId: req.user.id,
        data,
        requestId: req.id,
        ipAddress: req.ip,
      });

      return res.status(200).json({
        success: true,
        organization,
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/organizations/:organizationId/members
router.get(
  "/:organizationId/members",
  requireOrganizationMembership,
  requirePermission(PERMISSIONS.MEMBERS_READ),
  async (req, res, next) => {
    try {
      const members = await listOrganizationMembers(req.tenantScope.organizationId);
      return res.status(200).json({
        success: true,
        members,
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/v1/organizations/:organizationId/members/:membershipId
router.patch(
  "/:organizationId/members/:membershipId",
  requireOrganizationMembership,
  requirePermission(PERMISSIONS.MEMBERS_UPDATE_ROLE),
  async (req, res, next) => {
    try {
      const data = parseOrThrow(updateMemberRoleSchema, req.body);
      const membership = await changeMemberRole({
        organizationId: req.tenantScope.organizationId,
        membershipId: req.params.membershipId,
        newRole: data.role,
        actorUserId: req.user.id,
        actorRole: req.membership.role,
        requestId: req.id,
        ipAddress: req.ip,
      });

      return res.status(200).json({
        success: true,
        membership,
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/v1/organizations/:organizationId/members/:membershipId
router.delete(
  "/:organizationId/members/:membershipId",
  requireOrganizationMembership,
  requirePermission(PERMISSIONS.MEMBERS_REMOVE),
  async (req, res, next) => {
    try {
      await removeOrganizationMember({
        organizationId: req.tenantScope.organizationId,
        membershipId: req.params.membershipId,
        actorUserId: req.user.id,
        actorRole: req.membership.role,
        requestId: req.id,
        ipAddress: req.ip,
      });

      return res.status(200).json({
        success: true,
        message: "Member removed",
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/organizations/:organizationId/invitations
router.get(
  "/:organizationId/invitations",
  requireOrganizationMembership,
  requirePermission(PERMISSIONS.INVITATIONS_READ),
  async (req, res, next) => {
    try {
      const invitations = await listOrganizationInvitations(req.tenantScope.organizationId);
      return res.status(200).json({
        success: true,
        invitations,
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/v1/organizations/:organizationId/invitations
router.post(
  "/:organizationId/invitations",
  requireOrganizationMembership,
  requirePermission(PERMISSIONS.INVITATIONS_CREATE),
  async (req, res, next) => {
    try {
      const data = parseOrThrow(createInvitationSchema, req.body);
      const result = await createInvitation({
        organizationId: req.tenantScope.organizationId,
        email: data.email,
        role: data.role,
        actorUserId: req.user.id,
        actorRole: req.membership.role,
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
  }
);

// POST /api/v1/organizations/:organizationId/invitations/:invitationId/revoke
router.post(
  "/:organizationId/invitations/:invitationId/revoke",
  requireOrganizationMembership,
  requirePermission(PERMISSIONS.INVITATIONS_REVOKE),
  async (req, res, next) => {
    try {
      const invitation = await revokeInvitation({
        organizationId: req.tenantScope.organizationId,
        invitationId: req.params.invitationId,
        actorUserId: req.user.id,
        requestId: req.id,
        ipAddress: req.ip,
      });

      return res.status(200).json({
        success: true,
        invitation,
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/organizations/:organizationId/audit-logs
router.get(
  "/:organizationId/audit-logs",
  requireOrganizationMembership,
  requirePermission(PERMISSIONS.AUDIT_READ),
  async (req, res, next) => {
    try {
      const result = await getOrganizationAuditLogs({
        organizationId: req.tenantScope.organizationId,
        limit: req.query.limit,
        offset: req.query.offset,
      });

      return res.status(200).json({
        success: true,
        ...result,
        requestId: req.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
