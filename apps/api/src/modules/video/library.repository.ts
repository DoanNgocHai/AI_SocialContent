import { VideoLibrary } from "@ns/contracts";
import type { Prisma } from "@ns/database";

export async function listVideos(
	tx: Prisma.TransactionClient,
	workspaceId: string,
	membershipId: string,
	full: boolean,
) {
	const grants = full ? undefined : { some: { membershipId, revokedAt: null } };
	const available = await tx.plannedSlot.findMany({
		where: {
			workspaceId,
			preparedAt: { not: null },
			confirmedAt: null,
			channel: { status: "ACTIVE", grants },
			revision: { approvedBy: { not: null }, item: { channel: { grants } } },
		},
		select: {
			slotId: true,
			itemId: true,
			version: true,
			channelId: true,
			channel: { select: { name: true } },
			revision: { select: { item: { select: { version: true } } } },
		},
		orderBy: [{ preparedAt: "desc" }, { slotId: "asc" }],
	});
	const targets = new Map<
		string,
		Map<string, { slotId: string; channelId: string; name: string }>
	>();
	for (const slot of available) {
		if (slot.revision.item.version !== slot.version) continue;
		const key = `${slot.itemId}/${slot.version}`;
		let channels = targets.get(key);
		if (!channels) {
			channels = new Map();
			targets.set(key, channels);
		}
		if (!channels.has(slot.channelId))
			channels.set(slot.channelId, {
				slotId: slot.slotId,
				channelId: slot.channelId,
				name: slot.channel.name,
			});
	}
	// PostgreSQL computes payload sizes without sending the video bytes to Nest.
	const sizes = await tx.$queryRaw<
		{ itemId: string; version: number; title: string; bytes: number }[]
	>`
 SELECT v."itemId", v.version, r.title, octet_length(v.file) AS bytes
 FROM "PreparedVideo" v JOIN "PlannedRevision" r USING ("workspaceId","itemId",version)
 WHERE v."workspaceId"=${workspaceId}
 ORDER BY bytes DESC, v."itemId", v.version DESC`;
	const videos = sizes.flatMap((row) => {
		const channels = targets.get(`${row.itemId}/${row.version}`);
		return full || channels
			? [{ ...row, channels: Array.from(channels?.values() ?? []) }]
			: [];
	});
	return VideoLibrary.parse({
		scope: full ? "WORKSPACE" : "ACCESSIBLE",
		videos,
	});
}
