import { z } from "zod";
import { CatalogId, ChannelStatus } from "./channels.js";

const ids = z
	.array(CatalogId)
	.min(1)
	.max(50)
	.refine((values) => new Set(values).size === values.length);
const draft = z.strictObject({
	title: z.string().trim().min(1).max(160),
	text: z.string().trim().min(1).max(12000),
});
const reference = z.strictObject({
	itemId: z.uuid(),
	version: z.int().positive(),
});
const delivery = {
	slotId: z.uuid(),
	version: z.int().positive(),
	at: z.iso.datetime(),
};
export const CampaignCommand = z.discriminatedUnion("action", [
	z.strictObject({
		action: z.literal("move"),
		...delivery,
		nextAt: z.iso.datetime(),
	}),
	z.strictObject({ action: z.literal("prepare"), ...delivery }),
	z.strictObject({ action: z.literal("confirm"), ...delivery }),
	z.strictObject({
		action: z.literal("report"),
		...delivery,
		issue: z.string().trim().min(1).max(300),
	}),
	z.strictObject({
		action: z.literal("pause"),
		id: z.uuid(),
	}),
	z.strictObject({ action: z.literal("resume"), id: z.uuid() }),
	z.strictObject({
		action: z.literal("retry"),
		id: z.uuid(),
		slotIds: z
			.array(z.uuid())
			.min(1)
			.max(4500)
			.refine((ids) => new Set(ids).size === ids.length),
	}),
	z.strictObject({
		action: z.literal("create"),
		id: z.uuid(),
		name: z.string().trim().min(1).max(120),
		start: z.iso.datetime(),
		channelIds: ids,
		posts: z.array(draft).min(1).max(90),
	}),
	z.strictObject({
		action: z.literal("save"),
		id: z.uuid(),
		posts: z.array(reference.extend(draft.shape)).min(1).max(90),
	}),
	z.strictObject({
		action: z.enum(["approve", "plan"]),
		id: z.uuid(),
		posts: z.array(reference).min(1).max(90),
	}),
	z.strictObject({
		action: z.literal("channels"),
		channelIds: ids,
		status: ChannelStatus,
	}),
]);
export type CampaignCommand = z.infer<typeof CampaignCommand>;
export const CampaignSummary = z.object({
	id: z.uuid(),
	name: z.string(),
	paused: z.boolean(),
	start: z.iso.datetime(),
	channelIds: ids,
	itemIds: z.array(z.uuid()),
});
