import type { Prisma } from "@prisma/client";
import { membership } from "./index.js";

export async function approvedVideo(
	tx: Prisma.TransactionClient,
	target: {
		workspaceId: string;
		sessionId: string;
		itemId: string;
		channelId: string;
		at: string;
		version: number;
	},
) {
	const { workspaceId, sessionId, itemId, channelId, version } = target;
	const member = await membership(tx, sessionId, workspaceId);
	if (
		!member ||
		!["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(member.role)
	)
		return null;
	const grants =
		member.role === "OWNER" || member.role === "ADMIN"
			? undefined
			: { some: { membershipId: member.membershipId, revokedAt: null } };
	const channel = { workspaceId, status: "ACTIVE" as const, grants };
	return tx.plannedSlot.findFirst({
		where: {
			workspaceId,
			itemId,
			version,
			channelId,
			at: new Date(target.at),
			channel,
			revision: {
				approvedBy: { not: null },
				item: { version, channel: { workspaceId, grants } },
			},
		},
		select: {
			revision: { select: { text: true, title: true, sceneKeys: true } },
			channel: { select: { name: true, platform: true } },
		},
	});
}
