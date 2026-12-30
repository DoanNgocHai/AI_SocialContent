CREATE TABLE "BoardClip" (
 "workspaceId" TEXT NOT NULL, "itemId" TEXT NOT NULL, "digest" TEXT NOT NULL,
 "original" BYTEA NOT NULL, "author" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("workspaceId","itemId","digest"),
 FOREIGN KEY ("workspaceId","itemId") REFERENCES "PlannedItem"("workspaceId","id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "BoardExport" (
 "workspaceId" TEXT NOT NULL, "itemId" TEXT NOT NULL, "revision" INTEGER NOT NULL,
 "itemVersion" INTEGER NOT NULL, "file" BYTEA NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("workspaceId","itemId","revision","itemVersion"),
 FOREIGN KEY ("workspaceId","itemId","revision") REFERENCES "BoardRevision"("workspaceId","itemId","revision") ON DELETE CASCADE ON UPDATE CASCADE
);
