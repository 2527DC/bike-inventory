-- Additive-only migration for Part B schema items (Q3 role hierarchy, Q8 per-store Zoho org, Q6/M5 supervisor help capture)

-- 1. Q3: Strict 3-tier Role hierarchy (1 = Admin/System, 2 = Manager/Supervisor, 3 = Executor)
ALTER TABLE "roles" ADD COLUMN IF NOT EXISTS "hierarchyLevel" INTEGER NOT NULL DEFAULT 3;

UPDATE "roles"
SET "hierarchyLevel" = CASE
  WHEN "isSystem" = true OR UPPER("key") LIKE '%ADMIN%' THEN 1
  WHEN UPPER("key") LIKE '%MANAGER%' OR UPPER("key") LIKE '%SUPERVISOR%' THEN 2
  ELSE 3
END;

-- 2. Q8: Optional per-store Zoho organization ID (BCH vs BCC under 1 Zoho ID)
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "zohoOrganizationId" TEXT;

UPDATE "Store"
SET "zohoOrganizationId" = '60025709765'
WHERE "zohoOrganizationId" IS NULL
  AND (UPPER("code") IN ('BCH_STORE', 'BHARATHCYCLEHUB') OR UPPER("name") LIKE '%BCH%');

-- 3. Q6/M5: Supervisor Help Request & Screen/Voice Capture
CREATE TABLE IF NOT EXISTS "supervisor_help_requests" (
  "id" TEXT NOT NULL,
  "moduleKey" TEXT NOT NULL,
  "recordId" TEXT NOT NULL,
  "recordRef" TEXT,
  "storeId" TEXT,
  "warehouseId" TEXT,
  "requesterId" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "screenshotUrl" TEXT,
  "audioUrl" TEXT,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "resolvedById" TEXT,
  "resolutionNote" TEXT,
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "supervisor_help_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "supervisor_help_requests_moduleKey_recordId_idx" ON "supervisor_help_requests"("moduleKey", "recordId");
CREATE INDEX IF NOT EXISTS "supervisor_help_requests_status_createdAt_idx" ON "supervisor_help_requests"("status", "createdAt");

ALTER TABLE "supervisor_help_requests"
  ADD CONSTRAINT "supervisor_help_requests_requesterId_fkey"
  FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "supervisor_help_requests"
  ADD CONSTRAINT "supervisor_help_requests_resolvedById_fkey"
  FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
