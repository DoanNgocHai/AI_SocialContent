import { createHmac } from "node:crypto";
import {
	EditorialStart,
	editorialJobKey,
	editorialModel,
	editorialQuotaMessages,
} from "@ns/contracts";
import { membership } from "@ns/database";
import { advance } from "./editorial-pipeline.mjs";

export async function tick({
	db,
	redis,
	workspaceId,
	secret,
	quota,
	ask,
	search,
}) {
	const row = await db.studioRun.findFirst({
		where: { workspaceId, model: editorialModel, state: "QUEUED" },
		orderBy: { startedAt: "asc" },
	});
	if (!row) return false;
	const { actorId, runId, itemId, version } = row;
	const id = { workspaceId, actorId, runId };
	const key = editorialJobKey(workspaceId, actorId, runId);
	if (!(await redis.set(`${key}:lock`, "1", "EX", 300, "NX"))) return false;
	try {
		const raw = await redis.get(key);
		let job = null;
		if (raw) {
			try {
				job = JSON.parse(raw);
			} catch {
				/* expire an unreadable checkpoint without a provider call */
			}
		}
		const stage = !job?.sources
			? "RESEARCH"
			: job.draft
				? "REVIEWING"
				: job.round
					? "REVISING"
					: "WRITING";
		if (
			!(
				await db.studioRun.updateMany({
					where: { ...id, state: "QUEUED" },
					data: { state: stage },
				})
			).count
		)
			return false;
		async function finish(state, summary) {
			const done = !["PAUSED", "QUEUED"].includes(state);
			await db.studioRun.updateMany({
				where: { ...id, state: stage },
				data: {
					state,
					finishedAt: done ? new Date() : null,
					...(summary ? { route: { ...row.route, ...summary } } : {}),
				},
			});
			return true;
		}
		if (!job) return await finish("EXPIRED");
		async function check() {
			const { session } = job.scope;
			const scope = { session, workspaceId, actorId, itemId, version };
			const hash = createHmac("sha256", secret)
				.update(JSON.stringify([scope, job.start]))
				.digest("hex");
			if (
				hash !== row.requestDigest ||
				EditorialStart.parse(job.start).runId !== runId
			)
				throw Error("Stale");
			const member = await membership(db, session, workspaceId);
			if (member?.role !== "OWNER" || member.membershipId !== actorId)
				throw Error("Unauthorized");
			if (
				!(await db.plannedItem.findFirst({
					where: {
						workspaceId,
						id: itemId,
						version,
						studioRevision: row.route.studioRevision,
						studioDeletedAt: null,
					},
					select: { id: true },
				}))
			)
				throw Error("Stale");
			const board = await db.boardRevision.findFirst({
				where: { workspaceId, itemId },
				orderBy: { revision: "desc" },
				select: { revision: true },
			});
			if ((board?.revision ?? 0) !== job.start.revision) throw Error("Stale");
			if ((await redis.get(key)) !== raw) throw Error("Superseded");
		}
		try {
			await check();
			if (await redis.exists(key + ":pause"))
				return await finish("PAUSED", { reason: "USER" });
			const result = await quota(
				stage === "RESEARCH" ? "both" : stage === "REVIEWING" ? "agy" : "codex",
			);
			if (result !== true)
				return await finish("PAUSED", {
					reason:
						typeof result === "string" &&
						Object.hasOwn(editorialQuotaMessages, result)
							? result
							: "LIMIT",
				});
			await check();
			if (await redis.exists(`${key}:pause`)) return await finish("PAUSED");
			const state = await advance(job, { search, ask });
			await check();
			const terminal = ["DRAFT", "INSUFFICIENT", "SUCCEEDED"].includes(state);
			if (terminal) {
				delete job.previous;
				delete job.feedback;
				delete job.draft;
			}
			await redis.set(key, JSON.stringify(job), "KEEPTTL", "XX");
			return await finish(
				terminal ? state : "QUEUED",
				state === "INSUFFICIENT" || state === "DRAFT"
					? { reason: job.stopReason ?? "REVIEW" }
					: job.summary,
			);
		} catch (error) {
			return await finish("FAILED", {
				reason: error.message === "Timeout" ? "TIMEOUT" : "INVALID",
			});
		}
	} finally {
		await redis.del(`${key}:lock`);
	}
}
