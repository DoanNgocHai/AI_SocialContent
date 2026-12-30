CREATE TABLE "BoardRevision" (
 "workspaceId" TEXT NOT NULL, "itemId" TEXT NOT NULL, "revision" INTEGER NOT NULL,
 "author" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "content" JSONB NOT NULL,
 PRIMARY KEY ("workspaceId","itemId","revision"),
 FOREIGN KEY ("workspaceId","itemId") REFERENCES "PlannedItem"("workspaceId","id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "BoardImage" (
 "workspaceId" TEXT NOT NULL, "itemId" TEXT NOT NULL, "digest" TEXT NOT NULL,
 "original" BYTEA NOT NULL, "mime" TEXT NOT NULL, "author" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("workspaceId","itemId","digest"),
 FOREIGN KEY ("workspaceId","itemId") REFERENCES "PlannedItem"("workspaceId","id") ON DELETE CASCADE ON UPDATE CASCADE
);
