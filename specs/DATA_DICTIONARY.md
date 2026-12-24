# Từ điển dữ liệu · PostgreSQL

Sinh từ schema.prisma. Dấu ? cho phép null, [] là quan hệ nhiều. Các trường relation ảo không tạo cột. Khóa ngoại và hành động xóa xem bootstrap.sql. Thêm guards.sql sau DDL.

## User

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|sessions|`LoginSession[]`|—|
|passwordHash|`String?`|—|
|id|`String`|@id @default(cuid())|
|email|`String`|@unique|
|createdAt|`DateTime`|@default(now())|
|memberships|`Membership[]`|—|



## Workspace

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|budgetLimits|`BudgetLimit[]`|—|
|id|`String`|@id @default(cuid())|
|name|`String`|—|
|createdAt|`DateTime`|@default(now())|
|memberships|`Membership[]`|—|
|brandRows|`Brand[]`|—|
|channelGroupRows|`ChannelGroup[]`|—|
|connectionRows|`Connection[]`|—|
|channelRows|`Channel[]`|—|
|channelGroupMemberRows|`ChannelGroupMember[]`|—|
|campaignRows|`Campaign[]`|—|
|campaignChannelRows|`CampaignChannel[]`|—|
|contentRows|`Content[]`|—|
|revisionRows|`Revision[]`|—|
|sceneRows|`Scene[]`|—|
|assetRows|`Asset[]`|—|
|sceneAssetRows|`SceneAsset[]`|—|
|approvalRows|`Approval[]`|—|
|deliveryRows|`Delivery[]`|—|
|attemptRows|`Attempt[]`|—|
|outboxRows|`Outbox[]`|—|
|providerConnectionRows|`ProviderConnection[]`|—|
|modelCapabilityRows|`ModelCapability[]`|—|
|quotaWindowRows|`QuotaWindow[]`|—|
|budgetReservationRows|`BudgetReservation[]`|—|
|usageLedgerRows|`UsageLedger[]`|—|
|workflowVersionRows|`WorkflowVersion[]`|—|
|skillVersionRows|`SkillVersion[]`|—|
|runRows|`Run[]`|—|
|stepRunRows|`StepRun[]`|—|
|checkpointRows|`Checkpoint[]`|—|
|idempotencyRecordRows|`IdempotencyRecord[]`|—|
|auditEventRows|`AuditEvent[]`|—|
|metricSnapshotRows|`MetricSnapshot[]`|—|
|recommendationRows|`Recommendation[]`|—|



## Membership

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|grants|`ChannelGrant[]`|—|
|approvals|`Approval[]`|—|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|userId|`String`|—|
|role|`Role`|—|
|user|`User`|@relation(fields: [userId], references: [id])|

`@@id([workspaceId, id])` · `@@unique([workspaceId, userId])`

## Brand

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|name|`String`|—|
|channels|`Channel[]`|—|

`@@id([workspaceId, id])`

## ChannelGroup

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|name|`String`|—|
|members|`ChannelGroupMember[]`|—|

`@@id([workspaceId, id])`

## Connection

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|provider|`String`|—|
|secretRef|`String`|—|
|scopes|`Json`|—|
|expiresAt|`DateTime?`|—|
|status|`String`|—|
|channels|`Channel[]`|—|

`@@id([workspaceId, id])`

## Channel

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|grants|`ChannelGrant[]`|—|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|brandId|`String?`|—|
|connectionId|`String?`|—|
|platform|`String`|—|
|externalId|`String`|—|
|name|`String`|—|
|status|`String`|—|
|capabilities|`Json`|—|
|brand|`Brand?`|@relation(fields: [workspaceId, brandId], references: [workspaceId, id], onDelete: Restrict)|
|connection|`Connection?`|@relation(fields: [workspaceId, connectionId], references: [workspaceId, id], onDelete: Restrict)|
|groups|`ChannelGroupMember[]`|—|
|campaigns|`CampaignChannel[]`|—|
|deliveries|`Delivery[]`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, platform, externalId])`

## ChannelGroupMember

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|groupId|`String`|—|
|channelId|`String`|—|
|group|`ChannelGroup`|@relation(fields: [workspaceId, groupId], references: [workspaceId, id])|
|channel|`Channel`|@relation(fields: [workspaceId, channelId], references: [workspaceId, id])|

`@@id([workspaceId, id])` · `@@unique([workspaceId, groupId, channelId])`

## Campaign

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|topic|`String`|—|
|timezone|`String`|—|
|startDate|`DateTime`|@db.Date|
|days|`Int`|—|
|config|`Json`|—|
|status|`String`|—|
|channels|`CampaignChannel[]`|—|
|contents|`Content[]`|—|

`@@id([workspaceId, id])`

## CampaignChannel

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|campaignId|`String`|—|
|channelId|`String`|—|
|campaign|`Campaign`|@relation(fields: [workspaceId, campaignId], references: [workspaceId, id])|
|channel|`Channel`|@relation(fields: [workspaceId, channelId], references: [workspaceId, id])|

`@@id([workspaceId, id])` · `@@unique([workspaceId, campaignId, channelId])`

## Content

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|campaignId|`String`|—|
|slot|`String`|—|
|variant|`String`|—|
|topic|`String`|—|
|campaign|`Campaign`|@relation(fields: [workspaceId, campaignId], references: [workspaceId, id])|
|revisions|`Revision[]`|—|
|deliveries|`Delivery[]`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, campaignId, slot, variant])`

## Revision

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|contentId|`String`|—|
|version|`Int`|—|
|status|`RevisionStatus`|—|
|script|`Json`|—|
|timeline|`Json?`|—|
|content|`Content`|@relation(fields: [workspaceId, contentId], references: [workspaceId, id])|
|scenes|`Scene[]`|—|
|approvals|`Approval[]`|—|
|deliveries|`Delivery[]`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, contentId, id])` · `@@unique([workspaceId, contentId, version])`

## Scene

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|revisionId|`String`|—|
|ordinal|`Int`|—|
|durationMs|`Int`|—|
|prompt|`String`|—|
|narration|`String`|—|
|inputHash|`String`|—|
|revision|`Revision`|@relation(fields: [workspaceId, revisionId], references: [workspaceId, id])|
|assets|`SceneAsset[]`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, revisionId, ordinal])`

## Asset

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|objectKey|`String`|—|
|sha256|`String`|—|
|mimeType|`String`|—|
|rights|`Json`|—|
|retainUntil|`DateTime?`|—|
|scenes|`SceneAsset[]`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, objectKey])` · `@@index([workspaceId, sha256])`

## SceneAsset

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|sceneId|`String`|—|
|assetId|`String`|—|
|kind|`String`|—|
|scene|`Scene`|@relation(fields: [workspaceId, sceneId], references: [workspaceId, id])|
|asset|`Asset`|@relation(fields: [workspaceId, assetId], references: [workspaceId, id])|

`@@id([workspaceId, id])` · `@@unique([workspaceId, sceneId, assetId, kind])`

## Approval

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|reviewer|`Membership`|@relation(fields: [workspaceId, reviewerId], references: [workspaceId, id])|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|revisionId|`String`|—|
|reviewerId|`String`|—|
|decision|`String`|—|
|reason|`String?`|—|
|revision|`Revision`|@relation(fields: [workspaceId, revisionId], references: [workspaceId, id])|

`@@id([workspaceId, id])` · `@@index([workspaceId, revisionId])`

## Delivery

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|contentId|`String`|—|
|revisionId|`String?`|—|
|channelId|`String`|—|
|slotId|`String`|—|
|scheduledAt|`DateTime`|—|
|status|`DeliveryStatus`|—|
|externalId|`String?`|—|
|mode|`String`|@default("simulation")|
|content|`Content`|@relation(fields: [workspaceId, contentId], references: [workspaceId, id])|
|revision|`Revision?`|@relation(fields: [workspaceId, contentId, revisionId], references: [workspaceId, contentId, id], onDelete: Restrict)|
|channel|`Channel`|@relation(fields: [workspaceId, channelId], references: [workspaceId, id])|
|attempts|`Attempt[]`|—|
|metrics|`MetricSnapshot[]`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, channelId, slotId])` · `@@index([workspaceId, status, scheduledAt])`

## Attempt

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|deliveryId|`String`|—|
|number|`Int`|—|
|outcome|`String`|—|
|correlationId|`String`|—|
|error|`Json?`|—|
|delivery|`Delivery`|@relation(fields: [workspaceId, deliveryId], references: [workspaceId, id])|

`@@id([workspaceId, id])` · `@@unique([workspaceId, deliveryId, number])`

## Outbox

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|eventKey|`String`|—|
|payload|`Json`|—|
|processedAt|`DateTime?`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, eventKey])`

## ProviderConnection

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|usages|`UsageLedger[]`|—|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|provider|`String`|—|
|secretRef|`String`|—|
|status|`String`|—|
|config|`Json`|—|
|models|`ModelCapability[]`|—|

`@@id([workspaceId, id])`

## ModelCapability

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|connectionId|`String`|—|
|modelId|`String`|—|
|capabilities|`Json`|—|
|pricing|`Json`|—|
|verifiedAt|`DateTime?`|—|
|connection|`ProviderConnection`|@relation(fields: [workspaceId, connectionId], references: [workspaceId, id])|

`@@id([workspaceId, id])` · `@@unique([workspaceId, connectionId, modelId])`

## QuotaWindow

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|modelKey|`String`|—|
|windowStart|`DateTime`|—|
|windowEnd|`DateTime`|—|
|limitUnits|`BigInt`|—|
|usedUnits|`BigInt`|@default(0)|

`@@id([workspaceId, id])` · `@@unique([workspaceId, modelKey, windowStart])`

## BudgetReservation

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|run|`Run`|@relation(fields: [workspaceId, runId], references: [workspaceId, id])|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|runId|`String`|—|
|nodeKey|`String`|—|
|attempt|`Int`|—|
|amountMinor|`Decimal`|@db.Decimal(30, 12)|
|currency|`String`|—|
|status|`String`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, runId, nodeKey, attempt])`

## UsageLedger

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|providerConnectionId|`String`|—|
|providerConnection|`ProviderConnection`|@relation(fields: [workspaceId, providerConnectionId], references: [workspaceId, id])|
|run|`Run`|@relation(fields: [workspaceId, runId], references: [workspaceId, id])|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|providerEventId|`String`|—|
|runId|`String`|—|
|modelId|`String`|—|
|amountMinor|`Decimal`|@db.Decimal(30, 12)|
|currency|`String`|—|
|estimated|`Boolean`|—|
|units|`Json`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, providerConnectionId, providerEventId])`

## WorkflowVersion

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|workflowKey|`String`|—|
|version|`Int`|—|
|definition|`Json`|—|
|checksum|`String`|—|
|runs|`Run[]`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, workflowKey, version])`

## SkillVersion

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|skillKey|`String`|—|
|version|`String`|—|
|manifest|`Json`|—|
|checksum|`String`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, skillKey, version])`

## Run

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|reservations|`BudgetReservation[]`|—|
|usages|`UsageLedger[]`|—|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|workflowVersionId|`String?`|—|
|kind|`String`|—|
|status|`RunStatus`|—|
|input|`Json`|—|
|inputHash|`String`|—|
|progress|`Int`|@default(0)|
|workflowVersion|`WorkflowVersion?`|@relation(fields: [workspaceId, workflowVersionId], references: [workspaceId, id], onDelete: Restrict)|
|steps|`StepRun[]`|—|

`@@id([workspaceId, id])`

## StepRun

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|runId|`String`|—|
|nodeKey|`String`|—|
|iteration|`Int`|—|
|status|`RunStatus`|—|
|leaseUntil|`DateTime?`|—|
|output|`Json?`|—|
|run|`Run`|@relation(fields: [workspaceId, runId], references: [workspaceId, id])|
|checkpoints|`Checkpoint[]`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, runId, nodeKey, iteration])` · `@@index([workspaceId, status, leaseUntil])`

## Checkpoint

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|stepRunId|`String`|—|
|inputHash|`String`|—|
|artifactRefs|`Json`|—|
|stepRun|`StepRun`|@relation(fields: [workspaceId, stepRunId], references: [workspaceId, id])|

`@@id([workspaceId, id])` · `@@unique([workspaceId, stepRunId, inputHash])`

## IdempotencyRecord

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|scope|`String`|—|
|key|`String`|—|
|payloadHash|`String`|—|
|response|`Json`|—|

`@@id([workspaceId, id])` · `@@unique([workspaceId, scope, key])`

## AuditEvent

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|actorId|`String?`|—|
|action|`String`|—|
|resourceId|`String`|—|
|metadata|`Json`|—|

`@@id([workspaceId, id])` · `@@index([workspaceId, createdAt])`

## MetricSnapshot

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|deliveryId|`String`|—|
|source|`String`|—|
|observedAt|`DateTime`|—|
|metrics|`Json`|—|
|delivery|`Delivery`|@relation(fields: [workspaceId, deliveryId], references: [workspaceId, id])|

`@@id([workspaceId, id])` · `@@unique([workspaceId, deliveryId, source, observedAt])`

## Recommendation

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@default(cuid())|
|workspaceId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|updatedAt|`DateTime`|@updatedAt|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|
|channelId|`String`|—|
|evidence|`Json`|—|
|decision|`String`|—|

`@@id([workspaceId, id])` · `@@index([workspaceId, channelId])`

## LoginSession

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|id|`String`|@id @default(cuid())|
|userId|`String`|—|
|sessionDigest|`String`|@unique|
|createdAt|`DateTime`|@default(now())|
|expiresAt|`DateTime`|—|
|revokedAt|`DateTime?`|—|
|user|`User`|@relation(fields: [userId], references: [id])|

`@@index([userId, expiresAt])`

## ChannelGrant

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|workspaceId|`String`|—|
|membershipId|`String`|—|
|channelId|`String`|—|
|createdAt|`DateTime`|@default(now())|
|revokedAt|`DateTime?`|—|
|membership|`Membership`|@relation(fields: [workspaceId, membershipId], references: [workspaceId, id])|
|channel|`Channel`|@relation(fields: [workspaceId, channelId], references: [workspaceId, id])|

`@@id([workspaceId, membershipId, channelId])`

## BudgetLimit

|Trường|Kiểu|Ràng buộc Prisma|
|---|---|---|
|workspaceId|`String`|—|
|scopeKey|`String`|—|
|currency|`String`|—|
|startsAt|`DateTime`|—|
|endsAt|`DateTime`|—|
|limitMinor|`Decimal`|@db.Decimal(30, 12)|
|reservedMinor|`Decimal`|@default(0) @db.Decimal(30, 12)|
|spentMinor|`Decimal`|@default(0) @db.Decimal(30, 12)|
|workspace|`Workspace`|@relation(fields: [workspaceId], references: [id])|

`@@id([workspaceId, scopeKey, currency, startsAt])`
