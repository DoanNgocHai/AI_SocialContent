ALTER TABLE "FacebookPage"
 ADD COLUMN "checkedAt" TIMESTAMP(3),
 ADD COLUMN "avatarUrl" TEXT,
 ADD COLUMN "syncIssue" TEXT,
 ADD COLUMN "linkVersion" UUID NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE "SocialAccount"
 ADD COLUMN "checkedAt" TIMESTAMP(3),
 ADD COLUMN "avatarUrl" TEXT,
 ADD COLUMN "syncIssue" TEXT,
 ADD COLUMN "linkVersion" UUID NOT NULL DEFAULT gen_random_uuid();
