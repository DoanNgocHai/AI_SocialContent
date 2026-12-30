import type { LinkProfile } from "@ns/contracts";
import type { Prisma } from "@ns/database";
import { type Platform, settings } from "./profile.js";

type Tx = Prisma.TransactionClient;
const fields = {
	name: true,
	avatarUrl: true,
	checkedAt: true,
	syncIssue: true,
	linkVersion: true,
} as const;
type Row = {
	name: string;
	checkedAt: Date | null;
	avatarUrl: string | null;
	expiresAt?: Date;
	syncIssue: string | null;
	linkVersion: string;
};
export function profile(p: Platform, row: Row): LinkProfile {
	return {
		name: row.name,
		version: row.linkVersion,
		avatar: row.avatarUrl,
		checkedAt: row.checkedAt?.toISOString() ?? null,
		expiresAt: row.expiresAt?.toISOString() ?? null,
		state: !settings(p)
			? "DISABLED"
			: row.syncIssue === "RECONNECT"
				? "RECONNECT"
				: row.syncIssue
					? "ERROR"
					: row.expiresAt && row.expiresAt.getTime() <= Date.now()
						? "EXPIRED"
						: row.checkedAt
							? "VERIFIED"
							: "SAVED",
	};
}
export async function profiles(
	tx: Tx,
	workspaceId: string,
	channels: { id: string; platform: Platform; externalId: string }[],
) {
	const result = new Map<string, LinkProfile>();
	if (!channels.length) return result;
	const pages = await tx.facebookPage.findMany({
		where: { workspaceId },
		select: { ...fields, pageId: true },
	});
	const accounts = await tx.socialAccount.findMany({
		where: { workspaceId },
		select: { ...fields, expiresAt: true, provider: true, externalId: true },
	});
	const byKey = new Map<string, LinkProfile>();
	for (const page of pages)
		byKey.set(`facebook:${page.pageId}`, profile("facebook", page));
	for (const account of accounts)
		if (account.provider !== "facebook")
			byKey.set(
				`${account.provider}:${account.externalId}`,
				profile(account.provider, account),
			);
	for (const c of channels) {
		const match = byKey.get(`${c.platform}:${c.externalId}`);
		if (match) result.set(c.id, match);
	}
	return result;
}
export function account(
	tx: Tx,
	workspaceId: string,
	p: Platform,
	externalId: string,
) {
	return p === "facebook"
		? tx.facebookPage.findUnique({
				where: { workspaceId_pageId: { workspaceId, pageId: externalId } },
			})
		: tx.socialAccount.findUnique({
				where: {
					workspaceId_provider_externalId: {
						workspaceId,
						provider: p,
						externalId,
					},
				},
			});
}
