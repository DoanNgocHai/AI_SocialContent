CREATE TABLE "BoardVoice" (
 "workspaceId" TEXT NOT NULL, "itemId" TEXT NOT NULL, "digest" TEXT NOT NULL,
 "original" BYTEA NOT NULL, "durationMs" INTEGER NOT NULL CHECK (octet_length("original") BETWEEN 16000 AND 3840000 AND octet_length("original") % 2 = 0 AND "durationMs" = (octet_length("original")+31)/32), "author" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("workspaceId","itemId","digest"),
 FOREIGN KEY ("workspaceId","itemId") REFERENCES "PlannedItem"("workspaceId","id") ON DELETE CASCADE ON UPDATE CASCADE
);
