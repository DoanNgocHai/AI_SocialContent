import { z } from "zod";
import { CampaignSummary } from "./campaign.js";
import { Brand, CatalogId, ConnectionStatus, Platform } from "./channels.js";

import { Film } from "./video.js";

const fields = {
	title: z.string().trim().min(1).max(160),
	text: z.string().trim().min(1).max(12000),
};
const version = { itemId: z.uuid(), version: z.int().positive() };
export const PlannerCommand = z.discriminatedUnion("action", [
	z.strictObject({
		action: z.literal("create"),
		itemId: z.uuid(),
		channelId: CatalogId,
		...fields,
	}),
	z.strictObject({
		action: z.literal("trashProject"),
		...version,
		studioRevision: z.int().nonnegative(),
	}),
	z.strictObject({
		action: z.literal("restoreProject"),
		...version,
		studioRevision: z.int().nonnegative(),
	}),
	z.strictObject({ action: z.literal("edit"), ...version, ...fields }),
	Film.extend({
		action: z.literal("story"),
		...version,
		rights: z.literal(true),
		caption: fields.text.optional(),
	}),
	z.strictObject({ action: z.literal("approve"), ...version }),
	z.strictObject({
		action: z.literal("schedule"),
		...version,
		channelIds: z
			.array(CatalogId)
			.min(1)
			.max(50)
			.refine((ids) => new Set(ids).size === ids.length),
		at: z.iso.datetime(),
	}),
]);
export type PlannerCommand = z.infer<typeof PlannerCommand>;
export const LinkAction = z.strictObject({
	channelId: CatalogId,
	version: z.uuid(),
	action: z.enum(["sync", "disconnect"]),
});
export type LinkAction = z.infer<typeof LinkAction>;
export const LinkProfile = z.strictObject({
	name: z.string(),
	version: z.uuid(),
	avatar: z.url().nullable(),
	checkedAt: z.iso.datetime().nullable(),
	expiresAt: z.iso.datetime().nullable(),
	state: z.enum([
		"SAVED",
		"VERIFIED",
		"EXPIRED",
		"RECONNECT",
		"ERROR",
		"DISABLED",
	]),
});
export type LinkProfile = z.infer<typeof LinkProfile>;
export const LinkResult = z.strictObject({ profile: LinkProfile.nullable() });
export const PlannerView = z.object({
	campaigns: z.array(CampaignSummary),
	role: z.enum(["OWNER", "ADMIN", "MANAGER", "CREATOR", "REVIEWER", "ANALYST"]),
	channels: z.array(
		z.object({
			id: CatalogId,
			platform: Platform,
			brand: Brand.nullable(),
			profile: LinkProfile.nullable(),
			groups: z.array(Brand),
			connection: z
				.object({ name: z.string(), status: ConnectionStatus })
				.nullable(),
			name: z.string(),
			status: z.enum(["ACTIVE", "PAUSED"]),
		}),
	),
	items: z.array(
		z.object({
			...version,
			...fields,
			studioDeletedAt: z.iso.datetime().nullable().optional(),
			studioRevision: z.int().nonnegative().optional(),
			channelId: CatalogId,
			approved: z.boolean(),
			film: z.boolean(),
		}),
	),
	slots: z.array(
		z.object({
			...version,
			title: z.string(),
			text: z.string(),
			channelId: CatalogId,
			at: z.iso.datetime(),
			slotId: z.uuid(),
			film: z.boolean(),
			preparation: z.enum([
				"MANUAL",
				"PENDING",
				"RENDERING",
				"FAILED",
				"READY",
			]),
			campaignPaused: z.boolean(),
			preparationError: z.string().nullable(),
			confirmedAt: z.iso.datetime().nullable(),
			issue: z.string().nullable(),
			status: z.enum(["SCHEDULED", "NEEDS_REVIEW", "MANUAL_CONFIRMED"]),
		}),
	),
});
export const TeamRole = z.enum(["MANAGER", "CREATOR", "REVIEWER", "ANALYST"]);
const email = z.email().max(254);
export const AcceptInvitation = z.strictObject({
	email,
	password: z.string().min(1).max(256),
	code: z.string().regex(/^[a-f0-9]{64}$/),
});
export type AcceptInvitation = z.infer<typeof AcceptInvitation>;
export const AccessResult = z.strictObject({
	affected: z.int().min(0).max(1),
	code: z.string().optional(),
});
export const AccessChange = z.discriminatedUnion("action", [
	z.strictObject({ action: z.literal("invite"), email, role: TeamRole }),
	z.strictObject({ action: z.literal("cancel"), id: CatalogId }),
	z.strictObject({
		action: z.literal("role"),
		membershipId: CatalogId,
		role: TeamRole,
		previous: TeamRole,
	}),
	z.strictObject({
		action: z.enum(["grant", "revoke"]),
		membershipId: CatalogId,
		channelId: CatalogId,
	}),
]);
export type AccessChange = z.infer<typeof AccessChange>;
const facebookPage = z.strictObject({
	id: z.string().regex(/^\d+$/),
	name: z.string(),
});
export const FacebookPages = z.strictObject({
	enabled: z.boolean(),
	available: z.array(facebookPage),
	linked: z.array(facebookPage),
	selection: z.string().nullable(),
});
export type FacebookPages = z.infer<typeof FacebookPages>;
export const FacebookSelect = z.strictObject({
	id: facebookPage.shape.id,
	selection: z.string().regex(/^[a-f0-9]{64}$/),
});
export const FacebookLink = z.strictObject({ url: z.url() });
export const SocialAccount = z.strictObject({
	id: z.string().min(1).max(128),
	name: z.string().min(1),
});
export const SocialSelection = z.strictObject({
	id: SocialAccount.shape.id,
	selection: z.string().regex(/^[a-f0-9]{64}$/),
});
export const SocialAccounts = z.strictObject({
	enabled: z.boolean(),
	available: z.array(SocialAccount),
	linked: z.array(SocialAccount),
	selection: z.string().nullable(),
});
export type SocialAccounts = z.infer<typeof SocialAccounts>;
export const SocialRedirect = z.strictObject({ url: z.url() });
export const FacebookFlowStart = z.strictObject({
	state: z.string().regex(/^[a-f0-9]{64}$/),
});
export const FacebookFlowReceipt = z.strictObject({
	status: z.enum(["DENIED", "CODE_RECEIVED"]),
});
export const OAuthReadiness = z.strictObject({
	provider: Platform,
	scopes: z.array(z.string()),
	clientIdConfigured: z.boolean(),
	clientSecretConfigured: z.boolean(),
	redirect: z.enum(["MISSING", "VALID", "INVALID"]),
});
export type OAuthReadiness = z.infer<typeof OAuthReadiness>;
export const OperationsView = z.strictObject({
	oauth: z.array(OAuthReadiness),
	nextCursor: CatalogId.nullable(),
	invitations: z.array(
		z.strictObject({
			id: CatalogId,
			email,
			role: TeamRole,
			expiresAt: z.iso.datetime(),
		}),
	),
	members: z.array(
		z.strictObject({
			id: CatalogId,
			email: z.string(),
			role: PlannerView.shape.role,
			channelIds: z.array(CatalogId),
		}),
	),
	events: z
		.array(
			z.strictObject({
				id: CatalogId,
				at: z.iso.datetime(),
				actor: z.string().nullable(),
				action: z.string(),
				resourceId: z.string(),
			}),
		)
		.max(100),
	channels: z.array(
		z.strictObject({
			id: CatalogId,
			name: z.string(),
			platform: Platform,
			status: z.enum(["ACTIVE", "PAUSED"]),
			connection: ConnectionStatus.nullable(),
			profile: LinkProfile.nullable(),
			missing: z.array(z.enum(["channels:read", "videos:publish"])),
		}),
	),
});
export type OperationsView = z.infer<typeof OperationsView>;
export type PlannerView = z.infer<typeof PlannerView>;
