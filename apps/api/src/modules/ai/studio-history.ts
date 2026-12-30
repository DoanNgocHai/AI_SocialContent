import { createHmac } from "node:crypto";
import { ConflictException } from "@nestjs/common";
import {
	type StudioCommand,
	type TopicSummary,
	type TopicRoute,
	type StudioResult,
	TopicBrief,
	studioTopic,
	ProductionRules,
} from "@ns/contracts";
import type { Prisma } from "@ns/database";

export function studioHistory(
	db: Prisma.TransactionClient,
	secret: string,
	workspaceId: string,
	actorId: string,
	cmd: StudioCommand,
) {
	const key = { workspaceId, actorId, runId: cmd.runId };
	const creative = cmd.task === "creative" ? cmd : undefined;
	const ref = creative?.skillRef;
	let recorded = false;
	let route: (TopicRoute & { workflow: string; whatIf: boolean }) | undefined;
	return {
		async exists() {
			return !!(await db.studioRun.findUnique({
				where: { workspaceId_actorId_runId: key },
				select: { runId: true },
			}));
		},
		async verifySkill() {
			return verifyCreativeSkill(db, workspaceId, creative);
		},
		async beforeSend(body: unknown) {
			if (!cmd.model) throw new ConflictException();
			const packId = creative?.packId;
			const topic =
				creative?.mode === "topic"
					? studioTopic(
							packId,
							TopicBrief.parse(JSON.parse(creative.text)).topic,
							creative.instruction,
						)
					: undefined;
			route = topic
				? { ...topic.route, workflow: "studio-topic@1", whatIf: topic.whatIf }
				: undefined;
			const requestDigest = createHmac("sha256", secret)
				.update(
					JSON.stringify(["studio-request-v1", workspaceId, cmd.model, body]),
				)
				.digest("hex");
			const result = await db.studioRun.createMany({
				skipDuplicates: true,
				data: [
					{
						...key,
						itemId: cmd.itemId,
						version: cmd.version,
						model: cmd.model,
						task: cmd.task,
						mode: creative?.mode,
						packId,
						skillId: ref?.skillId,
						skillRevision: ref?.revision,
						route,
						requestDigest,
					},
				],
			});
			if (!result.count) throw new ConflictException();
			recorded = true;
		},
		async finish(
			output: StudioResult,
			ms: number,
			tokens?: number,
			summary?: TopicSummary,
		) {
			if (!recorded) return;
			await db.studioRun.update({
				where: { workspaceId_actorId_runId: key, state: "STARTED" },
				data: {
					route: route && summary ? { ...route, ...summary } : undefined,
					state: output.task === "error" ? output.reason : "SUCCEEDED",
					ms,
					tokens: tokens === undefined ? undefined : BigInt(tokens),
					finishedAt: new Date(),
				},
			});
		},
	};
}

export async function verifyCreativeSkill(
	db: Prisma.TransactionClient,
	workspaceId: string,
	creative?: Pick<
		Extract<StudioCommand, { task: "creative" }>,
		"skillRef" | "mode" | "instruction" | "text" | "packId"
	>,
) {
	const ref = creative?.skillRef;
	if (!creative || !ref) return;
	const stored = await db.videoSkillRevision.findUnique({
		where: { workspaceId_skillId_revision: { workspaceId, ...ref } },
		select: { production: true, story: true, ideas: true, shot: true },
	});
	const stage =
		creative.mode === "topic"
			? "story"
			: creative.mode === "sequence"
				? "shot"
				: creative.mode;
	if (!stored || stored[stage] !== creative.instruction)
		throw new ConflictException();
	if (creative.mode === "topic") {
		let brief: ReturnType<typeof TopicBrief.parse>;
		try {
			brief = TopicBrief.parse(JSON.parse(creative.text));
		} catch {
			throw new ConflictException();
		}
		if (brief.direction !== stored.shot) throw new ConflictException();
	}
	const pack = ProductionRules.optional().parse(
		stored.production ?? undefined,
	)?.packId;
	if (pack && pack !== creative.packId) throw new ConflictException();
}
