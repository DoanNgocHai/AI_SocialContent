CREATE TABLE "StudioRun" (
  "workspaceId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "runId" TEXT NOT NULL,
  "itemId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "task" TEXT NOT NULL,
  "mode" TEXT,
  "model" TEXT NOT NULL,
  "packId" TEXT,
  "skillId" TEXT,
  "skillRevision" INTEGER,
  "route" JSONB,
  "requestDigest" TEXT NOT NULL,
  "state" TEXT NOT NULL DEFAULT 'STARTED',
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finishedAt" TIMESTAMP(3),
  "ms" INTEGER,
  "tokens" BIGINT,
  CONSTRAINT "StudioRun_pkey" PRIMARY KEY ("workspaceId","actorId","runId"),
  CONSTRAINT "StudioRun_workspaceId_itemId_fkey" FOREIGN KEY ("workspaceId","itemId")
    REFERENCES "PlannedItem" ("workspaceId","id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "StudioRun_workspaceId_itemId_startedAt_idx" ON "StudioRun" ("workspaceId","itemId","startedAt");
