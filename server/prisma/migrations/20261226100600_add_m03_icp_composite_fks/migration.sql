-- Drop existing single-column FKs that are being replaced by composite FKs
ALTER TABLE "IcpProfile" DROP CONSTRAINT "IcpProfile_activeVersionId_fkey";
ALTER TABLE "IcpVersion" DROP CONSTRAINT "IcpVersion_icpProfileId_fkey";

-- Add composite unique constraints required as FK targets / 1:1 relation keys
CREATE UNIQUE INDEX "IcpProfile_id_organizationId_key" ON "IcpProfile"("id", "organizationId");
CREATE UNIQUE INDEX "IcpProfile_activeVersionId_id_key" ON "IcpProfile"("activeVersionId", "id");
CREATE UNIQUE INDEX "IcpVersion_id_icpProfileId_key" ON "IcpVersion"("id", "icpProfileId");

-- Enforce Requirement 2: IcpVersion.organizationId MUST match parent IcpProfile.organizationId
ALTER TABLE "IcpVersion"
  ADD CONSTRAINT "IcpVersion_icpProfileId_organizationId_fkey"
  FOREIGN KEY ("icpProfileId", "organizationId")
  REFERENCES "IcpProfile"("id", "organizationId")
  ON DELETE CASCADE
  ON UPDATE CASCADE;

-- Enforce Requirement 1: IcpProfile.activeVersionId MUST belong to that exact IcpProfile
ALTER TABLE "IcpProfile"
  ADD CONSTRAINT "IcpProfile_activeVersionId_id_fkey"
  FOREIGN KEY ("activeVersionId", "id")
  REFERENCES "IcpVersion"("id", "icpProfileId")
  ON DELETE NO ACTION
  ON UPDATE CASCADE;
