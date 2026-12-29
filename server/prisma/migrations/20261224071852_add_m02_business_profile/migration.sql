-- CreateEnum
CREATE TYPE "BusinessProfileStatus" AS ENUM ('DRAFT', 'APPROVED');

-- CreateEnum
CREATE TYPE "WebsiteAnalysisStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "BusinessProfile" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "companyName" TEXT,
    "websiteUrl" TEXT,
    "description" TEXT,
    "productsServices" JSONB NOT NULL DEFAULT '[]',
    "valueProposition" TEXT,
    "targetCustomers" TEXT,
    "targetGeography" TEXT,
    "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
    "messagingTone" TEXT,
    "companyContext" TEXT,
    "claims" JSONB NOT NULL DEFAULT '[]',
    "status" "BusinessProfileStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "approvedAt" TIMESTAMP(3),
    "approvedByUserId" TEXT,
    "approvedSnapshot" JSONB,
    "analysisMeta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessProfileSource" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "title" TEXT,
    "contentExcerpt" TEXT,
    "contentHash" TEXT NOT NULL,
    "httpStatus" INTEGER,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BusinessProfileSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessProfileVersion" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" "BusinessProfileStatus" NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BusinessProfileVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebsiteAnalysisJob" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "profileId" TEXT,
    "bullmqJobId" TEXT,
    "websiteUrl" TEXT NOT NULL,
    "normalizedUrl" TEXT NOT NULL,
    "status" "WebsiteAnalysisStatus" NOT NULL DEFAULT 'QUEUED',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "currentStep" TEXT,
    "pagesFetched" INTEGER NOT NULL DEFAULT 0,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "requestedByUserId" TEXT,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WebsiteAnalysisJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BusinessProfile_organizationId_key" ON "BusinessProfile"("organizationId");

-- CreateIndex
CREATE INDEX "BusinessProfile_organizationId_status_idx" ON "BusinessProfile"("organizationId", "status");

-- CreateIndex
CREATE INDEX "BusinessProfileSource_organizationId_profileId_idx" ON "BusinessProfileSource"("organizationId", "profileId");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessProfileSource_profileId_sourceUrl_key" ON "BusinessProfileSource"("profileId", "sourceUrl");

-- CreateIndex
CREATE INDEX "BusinessProfileVersion_organizationId_profileId_createdAt_idx" ON "BusinessProfileVersion"("organizationId", "profileId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessProfileVersion_profileId_version_key" ON "BusinessProfileVersion"("profileId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "WebsiteAnalysisJob_bullmqJobId_key" ON "WebsiteAnalysisJob"("bullmqJobId");

-- CreateIndex
CREATE INDEX "WebsiteAnalysisJob_organizationId_createdAt_idx" ON "WebsiteAnalysisJob"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "WebsiteAnalysisJob_organizationId_idempotencyKey_status_idx" ON "WebsiteAnalysisJob"("organizationId", "idempotencyKey", "status");

-- AddForeignKey
ALTER TABLE "BusinessProfile" ADD CONSTRAINT "BusinessProfile_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessProfile" ADD CONSTRAINT "BusinessProfile_approvedByUserId_fkey" FOREIGN KEY ("approvedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessProfileSource" ADD CONSTRAINT "BusinessProfileSource_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessProfileSource" ADD CONSTRAINT "BusinessProfileSource_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "BusinessProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessProfileVersion" ADD CONSTRAINT "BusinessProfileVersion_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessProfileVersion" ADD CONSTRAINT "BusinessProfileVersion_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "BusinessProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessProfileVersion" ADD CONSTRAINT "BusinessProfileVersion_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WebsiteAnalysisJob" ADD CONSTRAINT "WebsiteAnalysisJob_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WebsiteAnalysisJob" ADD CONSTRAINT "WebsiteAnalysisJob_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "BusinessProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WebsiteAnalysisJob" ADD CONSTRAINT "WebsiteAnalysisJob_requestedByUserId_fkey" FOREIGN KEY ("requestedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
