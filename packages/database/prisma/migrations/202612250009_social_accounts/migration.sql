CREATE TABLE "SocialAccount" (
 "workspaceId" TEXT NOT NULL REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "provider" "Platform" NOT NULL,
 "externalId" TEXT NOT NULL,
 "name" TEXT NOT NULL,
 "credential" TEXT NOT NULL,
 "expiresAt" TIMESTAMP(3) NOT NULL,
 PRIMARY KEY ("workspaceId","provider","externalId")
);
