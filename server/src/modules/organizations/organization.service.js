import crypto from "node:crypto";
import prisma from "../../config/prisma.js";
import { recordAuditEvent } from "../audit/audit.service.js";
import {
  findOrganizationsForUser,
  findOrganizationById,
  updateOrganizationById,
} from "./organization.repository.js";

function generateSlug(name) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "workspace"}-${suffix}`;
}

export async function listUserOrganizations(userId) {
  return findOrganizationsForUser(userId);
}

export async function getOrganization(organizationId) {
  return findOrganizationById(organizationId);
}

export async function createOrganization({
  name,
  timezone = "UTC",
  locale = "en",
  ownerUserId,
  requestId = null,
  ipAddress = null,
}) {
  const cleanName = name.trim();
  const slug = generateSlug(cleanName);

  const result = await prisma.$transaction(async (tx) => {
    const organization = await tx.organization.create({
      data: {
        name: cleanName,
        slug,
        timezone,
        locale,
        settings: { create: {} },
      },
      include: { settings: true },
    });

    const membership = await tx.membership.create({
      data: {
        organizationId: organization.id,
        userId: ownerUserId,
        role: "OWNER",
        status: "ACTIVE",
      },
    });

    await recordAuditEvent(
      {
        organizationId: organization.id,
        actorUserId: ownerUserId,
        action: "organization.created",
        resourceType: "organization",
        resourceId: organization.id,
        requestId,
        ipAddress,
        metadata: { name: cleanName, slug },
      },
      tx
    );

    return { organization, membership };
  });

  return {
    ...result.organization,
    role: result.membership.role,
    membershipId: result.membership.id,
  };
}

export async function updateOrganization({
  organizationId,
  actorUserId,
  data,
  requestId = null,
  ipAddress = null,
}) {
  const updated = await updateOrganizationById(organizationId, data);

  await recordAuditEvent({
    organizationId,
    actorUserId,
    action: "organization.updated",
    resourceType: "organization",
    resourceId: organizationId,
    requestId,
    ipAddress,
    metadata: { updatedFields: Object.keys(data) },
  });

  return updated;
}
