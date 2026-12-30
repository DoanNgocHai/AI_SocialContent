import { z } from "zod";

export const CatalogId = z.string().min(1).max(128);
const Name = z.string().min(1).max(120).regex(/\S/);
export const Platform = z.enum(["facebook", "tiktok", "youtube"]);
export const ChannelStatus = z.enum(["ACTIVE", "PAUSED"]);
export const ConnectionStatus = z.enum([
	"PENDING",
	"CONNECTED",
	"EXPIRED",
	"DISCONNECTED",
]);
export const Capability = z.strictObject({
	canSync: z.boolean(),
	canPublishVideo: z.boolean(),
});
const Entity = { id: CatalogId, name: Name };

export const Brand = z.strictObject(Entity);
export const ChannelGroup = z.strictObject({
	...Entity,
	channelIds: z.array(CatalogId),
});
export const SimulatedConnection = z.strictObject({
	...Entity,
	provider: Platform,
	status: ConnectionStatus,
	scopes: z.array(z.string().min(1).max(128)),
	mode: z.literal("simulation"),
});
export const Channel = z.strictObject({
	...Entity,
	platform: Platform,
	externalId: CatalogId,
	status: ChannelStatus,
	capabilities: Capability,
	groupIds: z.array(CatalogId),
	brandId: CatalogId.nullable(),
	connectionId: CatalogId.nullable(),
});

const GroupInput = z.strictObject({
	name: Name,
	channelIds: z.array(CatalogId).max(100),
});
const ChannelLinks = {
	brandId: CatalogId.nullable().optional(),
	connectionId: CatalogId.nullable().optional(),
};
export const BrandCreate = z.strictObject({ name: Name });
export const BrandUpdate = BrandCreate;
export const GroupCreate = GroupInput.refine(uniqueChannels);
export const GroupUpdate = GroupInput.partial()
	.refine(hasChanges)
	.refine(uniqueChannels);
export const ConnectionCreate = z.strictObject({
	name: Name,
	provider: Platform,
});
export const ConsentOutcome = z.enum(["success", "expired", "denied"]);
export type ConsentOutcome = z.infer<typeof ConsentOutcome>;
export const SimulateConsent = z.strictObject({ outcome: ConsentOutcome });
export const ConnectionUpdate = z.strictObject({ name: Name });
export const ChannelCreate = z.strictObject({
	name: Name,
	platform: Platform,
	externalId: CatalogId,
	...ChannelLinks,
});
export const ChannelUpdate = z
	.strictObject({
		name: Name.optional(),
		status: ChannelStatus.optional(),
		...ChannelLinks,
	})
	.refine(hasChanges);

function hasChanges(value: object) {
	return Object.keys(value).length > 0;
}

function uniqueChannels(value: { channelIds?: string[] }) {
	return (
		!value.channelIds ||
		new Set(value.channelIds).size === value.channelIds.length
	);
}

export const CatalogMutationKey = z
	.string()
	.regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/);

function page<T extends z.ZodType>(item: T) {
	return z.strictObject({
		items: z.array(item).max(20),
		nextCursor: CatalogId.nullable(),
	});
}
export const BrandPage = page(Brand);
export const GroupPage = page(ChannelGroup);
export const ConnectionPage = page(SimulatedConnection);
export const ChannelPage = page(Channel);

export type Brand = z.infer<typeof Brand>;
export type Channel = z.infer<typeof Channel>;
export type ChannelGroup = z.infer<typeof ChannelGroup>;
export type SimulatedConnection = z.infer<typeof SimulatedConnection>;
