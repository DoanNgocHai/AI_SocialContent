import { randomUUID } from "node:crypto";
import type { database, Prisma } from "@ns/database";
import { UnrecoverableError } from "bullmq";
import { renderFilm } from "./render-film.js";
import { renderText } from "./render-video.js";

const running: Prisma.PlannedSlotWhereInput = {
	revision: {
		item: { OR: [{ campaignId: null }, { campaign: { paused: false } }] },
	},
};
type Db = ReturnType<typeof database>;
async function authorized(
	tx: Prisma.TransactionClient,
	slotId: string,
	lease: string,
) {
	const slot = await tx.plannedSlot.findFirst({
		where: {
			...running,
			slotId,
			lease,
			confirmedAt: null,
			at: { lte: new Date() },
			channel: { status: "ACTIVE" },
		},
		include: { revision: { include: { item: true } } },
	});
	if (
		!slot?.scheduledBy ||
		!slot.revision.approvedBy ||
		slot.version !== slot.revision.item.version
	)
		return null;
	const { workspaceId, scheduledBy } = slot;
	const member = await tx.membership.findUnique({
		where: { workspaceId_id: { workspaceId, id: scheduledBy } },
	});
	if (!member) return null;
	if (member.role === "MANAGER") {
		const ids = new Set([slot.channelId, slot.revision.item.channelId]);
		const grants = await tx.channelGrant.count({
			where: {
				workspaceId,
				membershipId: scheduledBy,
				channelId: { in: [...ids] },
				revokedAt: null,
			},
		});
		if (grants !== ids.size) return null;
	} else if (member.role !== "OWNER" && member.role !== "ADMIN") return null;
	return slot;
}

async function prepareOne(db: Db) {
	const now = new Date();
	const due: Prisma.PlannedSlotWhereInput = {
		...running,
		scheduledBy: { not: null },
		preparedAt: null,
		preparationError: null,
		confirmedAt: null,
		at: { lte: now },
		channel: { status: "ACTIVE" },
		OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }],
	};
	const candidate = await db.plannedSlot.findFirst({
		where: due,
		orderBy: [{ at: "asc" }, { slotId: "asc" }],
		select: { slotId: true, attempts: true },
	});
	if (!candidate) return false;
	const { slotId, attempts } = candidate;
	const lease = randomUUID();
	// A dead worker's claim becomes eligible after the FFmpeg and ffprobe timeouts.
	const claim = await db.plannedSlot.updateMany({
		where: { ...due, slotId, attempts },
		data: {
			lease,
			nextAttemptAt: new Date(Date.now() + 180000),
			attempts: { increment: 1 },
		},
	});
	if (!claim.count) return true;
	try {
		const slot = await authorized(db, slotId, lease);
		if (!slot) throw new UnrecoverableError("CHECK_ACCESS");
		if (attempts >= 3) throw new UnrecoverableError("RENDER_FAILED");
		const key = {
			workspaceId: slot.workspaceId,
			itemId: slot.itemId,
			version: slot.version,
		};
		const where = { workspaceId_itemId_version: key };
		const cached = await db.preparedVideo.findUnique({
			where,
			select: { version: true },
		});
		const file = cached
			? null
			: slot.revision.sceneKeys.length
				? await renderFilm(db, key, slot.revision.sceneKeys, () =>
						authorized(db, slotId, lease),
					)
				: await renderText(slot.revision.text);
		await db.$transaction(
			async (tx) => {
				if (!(await authorized(tx, slotId, lease)))
					throw new UnrecoverableError("CHECK_ACCESS");
				if (file)
					await tx.preparedVideo.upsert({
						where,
						create: { ...key, file },
						update: {},
					});
				await tx.plannedSlot.update({
					where: { slotId, lease },
					data: { preparedAt: new Date(), lease: null, nextAttemptAt: null },
				});
			},
			{ isolationLevel: "Serializable" },
		);
	} catch (error) {
		const permanent = error instanceof UnrecoverableError;
		const failed = permanent || attempts >= 2;
		await db.plannedSlot.updateMany({
			where: { slotId, lease },
			data: {
				lease: null,
				nextAttemptAt: failed
					? null
					: new Date(Date.now() + 10000 * (attempts + 1)),
				preparationError: failed
					? permanent
						? error.message
						: "RENDER_FAILED"
					: null,
			},
		});
	}
	return true;
}

export function startScheduler(db: Db) {
	let stopped = false;
	let timer: ReturnType<typeof setTimeout>;
	let active: Promise<void>;
	async function tick() {
		let more = false;
		try {
			more = await prepareOne(db);
		} catch {
			console.error("Scheduler database unavailable");
		}
		if (!stopped)
			timer = setTimeout(
				() => {
					active = tick();
				},
				more ? 100 : 5000,
			);
	}
	active = tick();
	return async () => {
		stopped = true;
		clearTimeout(timer);
		await active;
	};
}
