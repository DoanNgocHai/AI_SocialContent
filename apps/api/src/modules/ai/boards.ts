import { createHash } from "node:crypto";
import {
	BadRequestException,
	ConflictException,
	NotFoundException,
} from "@nestjs/common";
import {
	BoardAsset,
	BoardImage,
	BoardRenderJob,
	BoardRenderState,
	type BoardSave,
	BoardView,
	BoardVoice,
	BoardVoiceRef,
	maxBoardMs,
	SeriesLibrary,
	sequenceManifest,
} from "@ns/contracts";
import type { Queue } from "bullmq";
import type { Infrastructure } from "../../infrastructure/infrastructure.module.js";
export class Boards {
	constructor(
		private db: Infrastructure["db"],
		private scope: { workspaceId: string; itemId: string },
		private author: string,
		private version: number,
		private queue: Queue,
		private sessionId: string,
	) {}
	async series() {
		const { workspaceId, itemId } = this.scope;
		const rows = await this.db.$queryRaw<{ profile: unknown }[]>`
 WITH profiles AS (
 SELECT DISTINCT ON (lower(trim(b.content #>> '{sequence,series,name}')))
 b.content #> '{sequence,series}' AS profile, b."createdAt"
 FROM "BoardRevision" b
 JOIN "PlannedItem" i ON i."workspaceId"=b."workspaceId" AND i.id=b."itemId"
 JOIN "PlannedItem" current_item ON current_item."workspaceId"=i."workspaceId" AND current_item."channelId"=i."channelId"
 WHERE b."workspaceId"=${workspaceId} AND current_item.id=${itemId} AND current_item.version=${this.version}
 AND i."studioDeletedAt" IS NULL AND trim(b.content #>> '{sequence,series,name}') <> ''
 ORDER BY lower(trim(b.content #>> '{sequence,series,name}')), b."createdAt" DESC, b.revision DESC, b."itemId"
 )
 SELECT profile FROM profiles ORDER BY "createdAt" DESC LIMIT 50`;
		return SeriesLibrary.parse(rows.map((row) => row.profile));
	}
	async manifest(revision: number) {
		return this.db.$transaction(
			async (tx) => {
				const item = await tx.plannedItem.findFirst({
					where: {
						workspaceId: this.scope.workspaceId,
						id: this.scope.itemId,
						version: this.version,
					},
					select: { id: true },
				});
				const row = await tx.boardRevision.findFirst({
					where: this.scope,
					orderBy: { revision: "desc" },
					select: { revision: true, content: true },
				});
				if (!row || !item || row.revision !== revision)
					throw new ConflictException();
				const plan = BoardView.parse({ revision, board: row.content }).board
					?.sequence;
				const manifest =
					plan &&
					sequenceManifest(plan, {
						...this.scope,
						itemVersion: this.version,
						revision,
					});
				if (!manifest) throw new ConflictException();
				const ids = [...new Set(manifest.shots.map((s) => s.imageDigest))];
				const count = await tx.boardImage.count({
					where: { ...this.scope, digest: { in: ids } },
				});
				if (count !== ids.length) throw new NotFoundException();
				await this.checkClips(
					tx,
					manifest.shots.map((s) => s.clipDigest),
				);
				await this.checkVoices(tx, manifest.shots);
				return manifest;
			},
			{ isolationLevel: "RepeatableRead" },
		);
	}
	async read(revision?: number) {
		const row = await this.db.boardRevision.findFirst({
			where: { ...this.scope, revision },
			orderBy: { revision: "desc" },
		});
		if (revision !== undefined && !row) throw new NotFoundException();
		return BoardView.parse({
			revision: row?.revision ?? 0,
			board: row?.content ?? null,
		});
	}
	async save({ revision, board }: ReturnType<typeof BoardSave.parse>) {
		return this.db.$transaction(async (tx) => {
			const { workspaceId, itemId: id } = this.scope;
			const locked = await tx.plannedItem.updateMany({
				where: {
					workspaceId,
					id,
					version: this.version,
					studioDeletedAt: null,
				},
				data: { planVersion: { increment: 0 } },
			});
			const last = await tx.boardRevision.findFirst({
				where: this.scope,
				orderBy: { revision: "desc" },
				select: { revision: true },
			});
			if (!locked.count || (last?.revision ?? 0) !== revision)
				throw new ConflictException();
			const refs =
				board.sequence?.series?.characters?.flatMap((c) =>
					c.portrait ? [c.portrait] : [],
				) ?? [];
			for (const digest of new Set(refs)) {
				if (await tx.boardImage.count({ where: { ...this.scope, digest } }))
					continue;
				const ref = await this.sharedPortrait(tx, digest);
				if (!ref) throw new NotFoundException();
				await tx.boardImage.createMany({
					data: [
						{
							...this.scope,
							author: this.author,
							digest,
							mime: ref.mime,
							original: new Uint8Array(ref.original),
						},
					],
					skipDuplicates: true,
				});
			}
			const ids = [
				...new Set([
					...board.shots.flatMap((s) => s.images),
					...(board.sequence?.shots.flatMap(({ image }) =>
						image ? [image.digest, ...(image.prior ? [image.prior] : [])] : [],
					) ?? []),
				]),
			];
			if (
				ids.length &&
				(await tx.boardImage.count({
					where: { ...this.scope, digest: { in: ids } },
				})) !== ids.length
			)
				throw new NotFoundException();
			await this.checkClips(
				tx,
				board.sequence?.shots.map((s) => s.image?.clipDigest) ?? [],
			);
			await this.checkVoices(tx, board.sequence?.shots ?? []);
			await tx.boardRevision.create({
				data: {
					...this.scope,
					author: this.author,
					revision: revision + 1,
					content: board,
				},
			});
			return { revision: revision + 1, board };
		});
	}
	async upload({ mime, data }: ReturnType<typeof BoardImage.parse>) {
		const original = Buffer.from(data, "base64");
		const header = {
			"image/png": "89504e470d0a1a0a",
			"image/jpeg": "ffd8ff",
			"image/webp": "52494646",
		}[mime];
		if (
			!original.subarray(0, 8).toString("hex").startsWith(header) ||
			(mime === "image/webp" && original.toString("ascii", 8, 12) !== "WEBP")
		)
			throw new BadRequestException();
		const digest = createHash("sha256").update(original).digest("hex");
		await this.db.boardImage.createMany({
			data: [{ ...this.scope, author: this.author, digest, mime, original }],
			skipDuplicates: true,
		});
		return BoardAsset.parse({ digest });
	}
	// Only approved character portraits saved on an active item of the same channel
	// may be carried into another episode. Never expose arbitrary shot images.
	private async sharedPortrait(
		tx: Pick<Infrastructure["db"], "$queryRaw">,
		digest: string,
	) {
		const { workspaceId, itemId } = this.scope;
		const rows = await tx.$queryRaw<{ mime: string; original: Uint8Array }[]>`
        SELECT img.mime,img.original FROM "BoardImage" img
        JOIN "PlannedItem" src ON src."workspaceId"=img."workspaceId" AND src.id=img."itemId"
        JOIN "PlannedItem" dst ON dst."workspaceId"=src."workspaceId" AND dst."channelId"=src."channelId"
        WHERE dst.id=${itemId} AND dst.version=${this.version} AND dst."workspaceId"=${workspaceId}
          AND src."studioDeletedAt" IS NULL AND dst."studioDeletedAt" IS NULL
          AND img.digest=${digest} AND EXISTS (
              SELECT 1 FROM "BoardRevision" b WHERE b."workspaceId"=img."workspaceId" AND b."itemId"=img."itemId"
              AND trim(b.content #>> '{sequence,series,name}') <> ''
              AND (b.content #> '{sequence,series,characters}') @> jsonb_build_array(jsonb_build_object('portrait',img.digest)))
        LIMIT 1`;
		return rows[0];
	}
	async image(digest: string) {
		const row =
			(await this.db.boardImage.findFirst({
				where: { ...this.scope, digest },
			})) ?? (await this.sharedPortrait(this.db, digest));
		if (!row) throw new NotFoundException();
		return BoardImage.parse({
			mime: row.mime,
			data: Buffer.from(row.original).toString("base64"),
		});
	}

	private async checkVoices(
		tx: Pick<Infrastructure["db"], "boardVoice">,
		shots: { voiceDigest?: string; durationMs: number }[],
	) {
		const ids = [
			...new Set(shots.flatMap((s) => (s.voiceDigest ? [s.voiceDigest] : []))),
		];
		if (!ids.length) return;
		const rows = await tx.boardVoice.findMany({
			where: { ...this.scope, digest: { in: ids } },
			select: { digest: true, durationMs: true },
		});
		const times = new Map(rows.map((r) => [r.digest, r.durationMs]));
		if (
			shots.some(
				(s) => s.voiceDigest && times.get(s.voiceDigest) !== s.durationMs,
			)
		)
			throw new BadRequestException();
	}
	async uploadVoice({ data }: ReturnType<typeof BoardVoice.parse>) {
		const original = Buffer.from(data, "base64");
		if (
			original.length < 16000 ||
			original.length > 3840000 ||
			original.length % 2
		)
			throw new BadRequestException();
		const digest = createHash("sha256").update(original).digest("hex");
		const durationMs = Math.ceil(original.length / 32);
		await this.db.boardVoice.createMany({
			data: [
				{ ...this.scope, author: this.author, digest, original, durationMs },
			],
			skipDuplicates: true,
		});
		return BoardVoiceRef.parse({ digest, durationMs });
	}
	async voice(digest: string) {
		const row = await this.db.boardVoice.findFirst({
			where: { ...this.scope, digest },
			select: { original: true },
		});
		if (!row) throw new NotFoundException();
		return BoardVoice.parse({
			data: Buffer.from(row.original).toString("base64"),
		});
	}

	private async checkClips(
		tx: Pick<Infrastructure["db"], "boardClip">,
		digests: (string | undefined)[],
	) {
		const ids = [...new Set(digests.filter((v): v is string => !!v))];
		if (
			ids.length &&
			(await tx.boardClip.count({
				where: { ...this.scope, digest: { in: ids } },
			})) !== ids.length
		)
			throw new NotFoundException();
	}
	async uploadClip(original: Buffer) {
		const digest = createHash("sha256").update(original).digest("hex");
		await this.db.boardClip.createMany({
			data: [
				{
					...this.scope,
					author: this.author,
					digest,
					original: new Uint8Array(original),
				},
			],
			skipDuplicates: true,
		});
		return { digest };
	}
	async clip(digest: string) {
		const clip = await this.db.boardClip.findFirst({
			where: { ...this.scope, digest },
		});
		if (!clip) throw new NotFoundException();
		return Buffer.from(clip.original);
	}
	private async current(revision: number) {
		const latest = await this.db.boardRevision.findFirst({
			where: this.scope,
			orderBy: { revision: "desc" },
			select: { revision: true },
		});
		if (latest?.revision !== revision) throw new ConflictException();
		return { ...this.scope, revision, itemVersion: this.version };
	}
	async file(revision: number) {
		const where = await this.current(revision);
		const result = await this.db.boardExport.findFirst({ where });
		if (!result) throw new NotFoundException();
		return Buffer.from(result.file);
	}
	async render(revision: number, start: boolean) {
		const where = await this.current(revision);
		if (await this.db.boardExport.count({ where }))
			return BoardRenderState.parse({ state: "ready", progress: 100 });
		const data = BoardRenderJob.parse({ ...where, sessionId: this.sessionId });
		const jobId = createHash("sha256")
			.update(JSON.stringify(data))
			.digest("hex");
		const job = await this.queue.getJob(jobId);
		const state = await job?.getState();
		if (job && state !== "failed" && state !== "completed")
			return BoardRenderState.parse({
				state: "pending",
				progress: Number(job.progress) || 0,
			});
		if (!start)
			return BoardRenderState.parse({
				state: job ? "failed" : "idle",
				progress: 0,
			});
		const plan = await this.manifest(revision);
		if (plan.durationMs > maxBoardMs) throw new BadRequestException();
		if (job) await job.retry(state === "completed" ? "completed" : "failed");
		else
			await this.queue.add("render-board", data, {
				jobId,
				attempts: 2,
				backoff: { type: "fixed", delay: 3000 },
				removeOnComplete: 100,
				removeOnFail: 100,
			});
		return BoardRenderState.parse({ state: "pending", progress: 0 });
	}
}
