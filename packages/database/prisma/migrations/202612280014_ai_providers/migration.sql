ALTER TABLE "PlannedItem" ADD COLUMN "studioPlan" JSONB, ADD COLUMN "planVersion" INTEGER NOT NULL DEFAULT 0;
CREATE TABLE "StudioProvider" (
 "workspaceId" TEXT NOT NULL REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "provider" TEXT NOT NULL, "credential" TEXT, "revision" INTEGER NOT NULL DEFAULT 1,
 "models" TEXT[] NOT NULL DEFAULT '{}', "checkedAt" TIMESTAMP(3),
 PRIMARY KEY ("workspaceId","provider")
);
