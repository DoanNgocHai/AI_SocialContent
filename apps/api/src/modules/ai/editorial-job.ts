import { createHmac } from "node:crypto";
import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	NotFoundException,
} from "@nestjs/common";
import {
	editorialHostKey,
	editorialJobKey,
	editorialModel,
	EditorialStatus,
	topicRequest,
	type EditorialStart,
} from "@ns/contracts";
import { membership, type Prisma } from "@ns/database";
import type Redis from "ioredis";
import { verifyCreativeSkill } from "./studio-history.js";

type Scope = {
	workspaceId: string;
	actorId: string;
	itemId: string;
	version: number;
	session: string;
};
export async function editorialJob(
	{ db, redis }: { db: Prisma.TransactionClient; redis: Redis },
	secret: string,
	scope: Scope,
	runId?: string,
	start?: EditorialStart,
	pause = false,
) {
	const { workspaceId, actorId, itemId, version, session } = scope;
	const member = await membership(db, session, workspaceId);
	if (member?.role !== "OWNER" || member.membershipId !== actorId) {
		if (runId) throw new ForbiddenException();
		return { online: false };
	}
	const online = !!(await redis.exists(editorialHostKey(workspaceId)));

	const item = await db.plannedItem.findFirst({
		where: { workspaceId, id: itemId, version, studioDeletedAt: null },
		select: {
			studioRevision: true,
			boards: {
				orderBy: { revision: "desc" },
				take: 1,
				select: { revision: true },
			},
		},
	});
	if (!item) throw new ConflictException();
	const revision = item.boards[0]?.revision ?? 0;
	if (!runId) {
		const recent = await db.studioRun.findFirst({
			where: {
				workspaceId,
				actorId,
				itemId,
				version,
				model: editorialModel,
				startedAt: { gt: new Date(Date.now() - 86400000) },
				route: { path: ["boardRevision"], equals: revision },
			},
			orderBy: { startedAt: "desc" },
			select: { runId: true },
		});
		if (!recent) return { online };
		runId = recent.runId;
	}
	const id = { workspaceId, actorId, runId };
	const key = editorialJobKey(workspaceId, actorId, runId);
	const where = { workspaceId_actorId_runId: id };
	const row = await db.studioRun.findUnique({ where });
	if (
		row &&
		(row.itemId !== itemId ||
			row.version !== version ||
			row.model !== editorialModel)
	)
		throw new ConflictException();
	if (
		pause &&
		row &&
		["QUEUED", "RESEARCH", "WRITING", "REVIEWING", "REVISING"].includes(
			row.state,
		)
	) {
		await redis.set(`${key}:pause`, "1", "EX", 86400);
		await db.studioRun.updateMany({
			where: { ...id, state: "QUEUED" },
			data: { state: "PAUSED" },
		});
	}
	if (start) {
		if (start.runId !== runId) throw new ConflictException();
		if (!online || start.revision !== revision) throw new ConflictException();
		if (JSON.stringify(start.brief).length > 7200)
			throw new BadRequestException();
		const { route, text } = topicRequest(
			start.packId,
			start.instruction,
			start.brief,
		);
		await verifyCreativeSkill(db, workspaceId, {
			...start,
			mode: "topic",
			text,
		});
		const requestDigest = createHmac("sha256", secret)
			.update(JSON.stringify([scope, start]))
			.digest("hex");
		if (row && row.requestDigest !== requestDigest)
			throw new ConflictException();
		if (!row) {
			const lock =
				editorialJobKey(workspaceId, actorId, itemId) +
				":revision:" +
				version +
				":" +
				revision;
			if (!(await redis.set(lock, runId, "EX", 86400, "NX")))
				throw new ConflictException();
			const inserted = await redis.set(
				key,
				JSON.stringify({
					scope,
					start,
					round: 0,
					studioRevision: item.studioRevision,
				}),
				"EX",
				86400,
				"NX",
			);
			if (!inserted) throw new ConflictException();
			try {
				await db.studioRun.create({
					data: {
						...id,
						itemId,
						version,
						model: editorialModel,
						task: "creative",
						mode: "topic",
						packId: start.packId,
						skillId: start.skillRef?.skillId,
						skillRevision: start.skillRef?.revision,
						requestDigest,
						route: {
							...route,
							workflow: "editorial@1",
							boardRevision: revision,
							studioRevision: item.studioRevision,
						},
						state: "QUEUED",
					},
				});
			} catch (e) {
				// The write may have committed before the connection was lost.
				if (!(await db.studioRun.findUnique({ where }))) {
					await redis.del(lock, key);
					throw e;
				}
			}
			return { online, runId, state: "QUEUED" };
		}
		if (row.state === "PAUSED" && (await redis.exists(key))) {
			await redis.del(`${key}:pause`);
			await db.studioRun.updateMany({
				where: { ...id, state: "PAUSED" },
				data: { state: "QUEUED" },
			});
			return { online, runId, state: "QUEUED" };
		}
	}
	if (!row) throw new NotFoundException();
	const raw = await redis.get(key);
	if (!raw) return { online, runId, state: "EXPIRED" };
	const snapshot = JSON.parse(raw);
	if (
		snapshot.start.revision !== revision ||
		snapshot.studioRevision !== item.studioRevision
	)
		throw new ConflictException();
	const savedReason = (row.route as { reason?: string } | null)?.reason;
	const reason =
		row.state === "PAUSED" && (await redis.exists(`${key}:pause`))
			? "USER"
			: row.state === "PAUSED" ||
					row.state === "FAILED" ||
					row.state === "INSUFFICIENT"
				? savedReason
				: undefined;
	const interrupted =
		["RESEARCH", "WRITING", "REVIEWING", "REVISING"].includes(row.state) &&
		!(await redis.exists(`${key}:lock`));
	return EditorialStatus.parse({
		online,
		runId,
		topic: snapshot.start.brief.topic,
		revision,
		reason,
		state: interrupted ? "FAILED" : row.state,
		round: snapshot.round,
		draft: row.state === "DRAFT" ? snapshot.preview : undefined,
		output: row.state === "SUCCEEDED" ? snapshot.output : undefined,
		direction: row.state === "SUCCEEDED" ? snapshot.direction : undefined,
		sources: snapshot.sources?.map(
			({ title, url }: { title: string; url: string }) => ({ title, url }),
		),
	});
}
