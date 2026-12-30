CREATE TABLE "VideoSkillRevision" (
 "workspaceId" TEXT NOT NULL REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "skillId" TEXT NOT NULL, "revision" INTEGER NOT NULL, "authorId" TEXT NOT NULL,
 "name" TEXT NOT NULL, "ideas" TEXT NOT NULL, "story" TEXT NOT NULL, "shot" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("workspaceId","skillId","revision")
);
CREATE TABLE "VideoSkillDefault" (
 "workspaceId" TEXT NOT NULL, "channelId" TEXT NOT NULL, "skillId" TEXT NOT NULL, "revision" INTEGER NOT NULL,
 PRIMARY KEY ("workspaceId","channelId"),
 FOREIGN KEY ("workspaceId","channelId") REFERENCES "Channel"("workspaceId","id") ON DELETE CASCADE ON UPDATE CASCADE,
 FOREIGN KEY ("workspaceId","skillId","revision") REFERENCES "VideoSkillRevision"("workspaceId","skillId","revision") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "VideoSkillDefault_workspaceId_skillId_revision_idx" ON "VideoSkillDefault"("workspaceId","skillId","revision");
