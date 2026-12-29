-- CreateEnum
CREATE TYPE "IcpStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "IcpOrigin" AS ENUM ('MANUAL', 'AI_SUGGESTED');

-- CreateTable
CREATE TABLE "IcpProfile" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "businessProfileId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "IcpStatus" NOT NULL DEFAULT 'DRAFT',
    "origin" "IcpOrigin" NOT NULL DEFAULT 'MANUAL',
    "currentVersion" INTEGER NOT NULL DEFAULT 1,
    "activeVersionId" TEXT,
    "industries" JSONB NOT NULL DEFAULT '[]',
    "geographies" JSONB NOT NULL DEFAULT '[]',
    "companySizes" JSONB NOT NULL DEFAULT '[]',
    "jobTitles" JSONB NOT NULL DEFAULT '[]',
    "departments" JSONB NOT NULL DEFAULT '[]',
    "seniorities" JSONB NOT NULL DEFAULT '[]',
    "keywords" JSONB NOT NULL DEFAULT '[]',
    "exclusions" JSONB NOT NULL DEFAULT '[]',
    "signals" JSONB NOT NULL DEFAULT '[]',
    "evidence" JSONB NOT NULL DEFAULT '[]',
    "metadata" JSONB,
    "activatedAt" TIMESTAMP(3),
    "activatedByUserId" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IcpProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IcpVersion" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "icpProfileId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" "IcpStatus" NOT NULL,
    "origin" "IcpOrigin" NOT NULL DEFAULT 'MANUAL',
    "businessProfileVersion" INTEGER,
    "snapshot" JSONB NOT NULL,
    "changeNote" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IcpVersion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "IcpProfile_activeVersionId_key" ON "IcpProfile"("activeVersionId");

-- CreateIndex
CREATE INDEX "IcpProfile_organizationId_status_idx" ON "IcpProfile"("organizationId", "status");

-- CreateIndex
CREATE INDEX "IcpProfile_organizationId_createdAt_idx" ON "IcpProfile"("organizationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "IcpProfile_organizationId_name_key" ON "IcpProfile"("organizationId", "name");

-- CreateIndex
CREATE INDEX "IcpVersion_organizationId_icpProfileId_createdAt_idx" ON "IcpVersion"("organizationId", "icpProfileId", "createdAt");

-- CreateIndex
CREATE INDEX "IcpVersion_organizationId_status_idx" ON "IcpVersion"("organizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "IcpVersion_icpProfileId_version_key" ON "IcpVersion"("icpProfileId", "version");

-- AddForeignKey
ALTER TABLE "IcpProfile" ADD CONSTRAINT "IcpProfile_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IcpProfile" ADD CONSTRAINT "IcpProfile_businessProfileId_fkey" FOREIGN KEY ("businessProfileId") REFERENCES "BusinessProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IcpProfile" ADD CONSTRAINT "IcpProfile_activatedByUserId_fkey" FOREIGN KEY ("activatedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IcpProfile" ADD CONSTRAINT "IcpProfile_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IcpProfile" ADD CONSTRAINT "IcpProfile_activeVersionId_fkey" FOREIGN KEY ("activeVersionId") REFERENCES "IcpVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IcpVersion" ADD CONSTRAINT "IcpVersion_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IcpVersion" ADD CONSTRAINT "IcpVersion_icpProfileId_fkey" FOREIGN KEY ("icpProfileId") REFERENCES "IcpProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IcpVersion" ADD CONSTRAINT "IcpVersion_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Enforce append-only immutability on historical IcpVersion snapshots at the database layer.
-- Deletes remain allowed solely for ON DELETE CASCADE when an organization or ICP profile is removed.
CREATE OR REPLACE FUNCTION prevent_icp_version_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'IcpVersion snapshots are immutable and cannot be updated';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_icp_version_update
BEFORE UPDATE ON "IcpVersion"
FOR EACH ROW
EXECUTE FUNCTION prevent_icp_version_mutation();
