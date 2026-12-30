ALTER TABLE "PlannedRevision" ADD COLUMN "sceneKeys" TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
 ADD CONSTRAINT "six_or_text" CHECK (cardinality("sceneKeys") IN (0,6));

CREATE TABLE "StoryScene" (
 "workspaceId" TEXT NOT NULL, "itemId" TEXT NOT NULL, "digest" TEXT NOT NULL,
 "subtitle" TEXT NOT NULL, "image" BYTEA NOT NULL, "voice" BYTEA NOT NULL,
 "imageSource" TEXT NOT NULL, "voiceSource" TEXT NOT NULL,
 "grantedBy" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "clip" BYTEA, "clipHash" TEXT, "renderer" TEXT,
 PRIMARY KEY ("workspaceId","itemId","digest"),
 FOREIGN KEY ("workspaceId","itemId") REFERENCES "PlannedItem"("workspaceId","id") ON DELETE CASCADE ON UPDATE CASCADE,
 CHECK (octet_length("voice") BETWEEN 3200 AND 320000 AND octet_length("voice")%2=0),
 CHECK (octet_length("image") BETWEEN 100 AND 240000)
);
