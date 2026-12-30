-- CreateTable
CREATE TABLE "PlannedItem" (
    "workspaceId" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "PlannedItem_pkey" PRIMARY KEY ("workspaceId","id")
);

-- CreateTable
CREATE TABLE "PlannedRevision" (
    "workspaceId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "approvedBy" TEXT,

    CONSTRAINT "PlannedRevision_pkey" PRIMARY KEY ("workspaceId","itemId","version")
);

-- CreateTable
CREATE TABLE "PlannedSlot" (
    "workspaceId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "itemId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,

    CONSTRAINT "PlannedSlot_pkey" PRIMARY KEY ("workspaceId","channelId","at")
);

-- CreateIndex
CREATE INDEX "PlannedSlot_workspaceId_itemId_version_idx" ON "PlannedSlot"("workspaceId", "itemId", "version");

-- AddForeignKey
ALTER TABLE "PlannedItem" ADD CONSTRAINT "PlannedItem_workspaceId_channelId_fkey" FOREIGN KEY ("workspaceId", "channelId") REFERENCES "Channel"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlannedRevision" ADD CONSTRAINT "PlannedRevision_workspaceId_itemId_fkey" FOREIGN KEY ("workspaceId", "itemId") REFERENCES "PlannedItem"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlannedSlot" ADD CONSTRAINT "PlannedSlot_workspaceId_itemId_version_fkey" FOREIGN KEY ("workspaceId", "itemId", "version") REFERENCES "PlannedRevision"("workspaceId", "itemId", "version") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlannedSlot" ADD CONSTRAINT "PlannedSlot_workspaceId_channelId_fkey" FOREIGN KEY ("workspaceId", "channelId") REFERENCES "Channel"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
