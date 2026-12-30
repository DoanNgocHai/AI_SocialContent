-- AlterTable
ALTER TABLE "PlannedSlot" ADD COLUMN     "confirmedAt" TIMESTAMP(3),
ADD COLUMN     "confirmedBy" TEXT,
ADD COLUMN     "issue" TEXT,
ADD COLUMN     "originalAt" TIMESTAMP(3),
ADD COLUMN     "slotId" UUID NOT NULL DEFAULT gen_random_uuid();

-- CreateIndex
CREATE UNIQUE INDEX "PlannedSlot_slotId_key" ON "PlannedSlot"("slotId");
