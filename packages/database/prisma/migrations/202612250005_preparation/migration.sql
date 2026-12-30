-- AlterTable
ALTER TABLE "PlannedSlot" ADD COLUMN     "attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lease" TEXT,
ADD COLUMN     "nextAttemptAt" TIMESTAMP(3),
ADD COLUMN     "preparationError" TEXT,
ADD COLUMN     "preparedAt" TIMESTAMP(3),
ADD COLUMN     "scheduledBy" TEXT;

-- CreateTable
CREATE TABLE "PreparedVideo" (
    "workspaceId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "file" BYTEA NOT NULL,

    CONSTRAINT "PreparedVideo_pkey" PRIMARY KEY ("workspaceId","itemId","version")
);

-- CreateIndex
CREATE INDEX "PlannedSlot_preparedAt_confirmedAt_at_idx" ON "PlannedSlot"("preparedAt", "confirmedAt", "at");

-- AddForeignKey
ALTER TABLE "PreparedVideo" ADD CONSTRAINT "PreparedVideo_workspaceId_itemId_version_fkey" FOREIGN KEY ("workspaceId", "itemId", "version") REFERENCES "PlannedRevision"("workspaceId", "itemId", "version") ON DELETE CASCADE ON UPDATE CASCADE;
