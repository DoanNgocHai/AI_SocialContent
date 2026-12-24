-- Apply once, after bootstrap.sql, in a disposable DB.
ALTER TABLE "Delivery" ADD CONSTRAINT delivery_revision_required CHECK (status NOT IN ('SCHEDULED','SENDING','UNKNOWN','PUBLISHED') OR "revisionId" IS NOT NULL),
 ADD CONSTRAINT mode_whitelist CHECK (mode IN ('simulation','live'));
ALTER TABLE "BudgetLimit" ADD CONSTRAINT budget_bounds CHECK ("limitMinor" >= 0 AND "reservedMinor" >= 0 AND "spentMinor" >= 0 AND "spentMinor" + "reservedMinor" <= "limitMinor" AND "startsAt" < "endsAt");
ALTER TABLE "Campaign" ADD CONSTRAINT campaign_days CHECK (days BETWEEN 1 AND 90);
ALTER TABLE "Scene" ADD CONSTRAINT scene_duration CHECK ("durationMs">0);
CREATE UNIQUE INDEX delivery_no_overlap ON "Delivery" ("workspaceId","channelId","scheduledAt",mode) WHERE status IN ('SCHEDULED','SENDING','UNKNOWN','PUBLISHED');
