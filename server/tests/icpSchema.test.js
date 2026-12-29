import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, "..", "prisma", "schema.prisma");
const migrationPath = path.resolve(
  __dirname,
  "..",
  "prisma",
  "migrations",
  "20261226095050_add_m03_icp_schema",
  "migration.sql"
);

describe("M03-T001 ICP Schema & Immutable Version Snapshots", () => {
  const schema = fs.readFileSync(schemaPath, "utf8");
  const migration = fs.readFileSync(migrationPath, "utf8");

  it("defines IcpStatus and IcpOrigin enums", () => {
    expect(schema).toContain("enum IcpStatus");
    expect(schema).toContain("DRAFT");
    expect(schema).toContain("ACTIVE");
    expect(schema).toContain("ARCHIVED");
    expect(schema).toContain("enum IcpOrigin");
    expect(schema).toContain("MANUAL");
    expect(schema).toContain("AI_SUGGESTED");
  });

  it("defines IcpProfile with multi-ICP tenancy, targeting fields, and activeVersionId pointer", () => {
    const modelBlock = schema.slice(
      schema.indexOf("model IcpProfile {"),
      schema.indexOf("model IcpVersion {")
    );
    expect(modelBlock).toContain("organizationId");
    expect(modelBlock).toContain("businessProfileId");
    expect(modelBlock).toContain("activeVersionId");
    expect(modelBlock).toContain("industries");
    expect(modelBlock).toContain("geographies");
    expect(modelBlock).toContain("companySizes");
    expect(modelBlock).toContain("jobTitles");
    expect(modelBlock).toContain("departments");
    expect(modelBlock).toContain("seniorities");
    expect(modelBlock).toContain("keywords");
    expect(modelBlock).toContain("exclusions");
    expect(modelBlock).toContain("signals");
    expect(modelBlock).toContain("evidence");
    expect(modelBlock).toContain("@@unique([organizationId, name])");
    expect(modelBlock).toContain("@@index([organizationId, status])");
  });

  it("defines IcpVersion as append-only without updatedAt and unique per (icpProfileId, version)", () => {
    const modelBlock = schema.slice(schema.indexOf("model IcpVersion {"));
    expect(modelBlock).toContain("organizationId");
    expect(modelBlock).toContain("icpProfileId");
    expect(modelBlock).toContain("version");
    expect(modelBlock).toContain("status");
    expect(modelBlock).toContain("origin");
    expect(modelBlock).toContain("businessProfileVersion");
    expect(modelBlock).toContain("snapshot");
    expect(modelBlock).toContain("createdByUserId");
    expect(modelBlock).toContain("createdAt");
    expect(modelBlock).not.toContain("updatedAt");
    expect(modelBlock).toContain("@@unique([icpProfileId, version])");
    expect(modelBlock).toContain("@@index([organizationId, icpProfileId, createdAt])");
  });

  it("migration enforces PostgreSQL trigger preventing IcpVersion updates", () => {
    expect(migration).toContain('CREATE TABLE "IcpProfile"');
    expect(migration).toContain('CREATE TABLE "IcpVersion"');
    expect(migration).toContain("prevent_icp_version_mutation()");
    expect(migration).toContain("BEFORE UPDATE ON \"IcpVersion\"");
    expect(migration).toContain("IcpVersion snapshots are immutable and cannot be updated");
  });

  it("enforces composite foreign keys for activeVersionId ownership and organizationId match", () => {
    const hardeningMigration = fs.readFileSync(
      path.resolve(
        __dirname,
        "..",
        "prisma",
        "migrations",
        "20261226100600_add_m03_icp_composite_fks",
        "migration.sql"
      ),
      "utf8"
    );
    expect(schema).toContain("@@unique([id, organizationId])");
    expect(schema).toContain("@@unique([activeVersionId, id])");
    expect(schema).toContain("@@unique([id, icpProfileId])");
    expect(hardeningMigration).toContain('FOREIGN KEY ("icpProfileId", "organizationId")');
    expect(hardeningMigration).toContain('REFERENCES "IcpProfile"("id", "organizationId")');
    expect(hardeningMigration).toContain('FOREIGN KEY ("activeVersionId", "id")');
    expect(hardeningMigration).toContain('REFERENCES "IcpVersion"("id", "icpProfileId")');
  });
});
