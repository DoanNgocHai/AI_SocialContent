CREATE TABLE "Invitation" (
 "id" TEXT PRIMARY KEY,
 "workspaceId" TEXT NOT NULL REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "email" TEXT NOT NULL,
 "role" "Role" NOT NULL CHECK ("role" NOT IN ('OWNER','ADMIN')),
 "digest" TEXT NOT NULL UNIQUE,
 "expiresAt" TIMESTAMP(3) NOT NULL,
 UNIQUE ("workspaceId","email")
);
CREATE INDEX "AuditEvent_workspaceId_createdAt_id_idx" ON "AuditEvent"("workspaceId","createdAt","id");
