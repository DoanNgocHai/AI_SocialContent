ALTER TABLE "StoryScene" ADD COLUMN "motion" BYTEA CHECK (octet_length("motion") BETWEEN 1 AND 2000000);
