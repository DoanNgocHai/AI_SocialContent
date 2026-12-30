import { createHash } from "node:crypto";
import {
	Body,
	ConflictException,
	Controller,
	ForbiddenException,
	Get,
	Header,
	HttpCode,
	Inject,
	Injectable,
	Logger,
	Module,
	NotFoundException,
	Param,
	ParseIntPipe,
	ParseUUIDPipe,
	Post,
	Query,
	Req,
	StreamableFile,
} from "@nestjs/common";
import {
	apiDefaults,
	BoardAsset,
	BoardImage,
	BoardRenderRequest,
	BoardSave,
	BoardVoice,
	ModelList,
	ModelProbe,
	PlanView,
	PlaygroundCommand,
	PlaygroundResponse,
	ProbeResult,
	ProviderAction,
	ProviderView,
	SpeechAction,
	SpeechPreview,
	SpeechShot,
	type StudioCatalog,
	StudioCommand,
	StudioDefaults,
	StudioResult,
	StudioSettings,
	speechSample,
	studioInitial,
	VideoSkillAction,
} from "@ns/contracts";
import { membership } from "@ns/database";
import { Queue } from "bullmq";
import type { Request } from "express";
import {
	ApiConfig,
	Infrastructure,
	InfrastructureModule,
} from "../../infrastructure/infrastructure.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { AuthService } from "../auth/auth.service.js";
import { parse } from "../catalog/catalog.input.js";
import { normalize } from "../planner/motion.js";
import { Boards } from "./boards.js";
import { vieNeuCatalog, vieNeuSample } from "./vieneu.js";
import { SpeechService } from "./elevenlabs.js";
import { generate } from "./local.js";
import { choices, Providers } from "./providers.js";
import { allowed, modelUsage, modelWindow, slots } from "./quota.js";
import { EditorialStart } from "@ns/contracts";
import { editorialJob } from "./editorial-job.js";
import { studioHistory } from "./studio-history.js";
import { VideoSkillsService } from "./video-skills.js";

@Injectable()
export class Gateway {
	private readonly queue: Queue;
	onModuleDestroy() {
		return this.queue.close();
	}
	constructor(
		@Inject(ApiConfig) private config: ApiConfig,
		@Inject(Infrastructure) private infra: Infrastructure,
		@Inject(Providers) private connections: Providers,
	) {
		this.queue = new Queue("ns-board", {
			connection: { url: config.settings.REDIS_URL, maxRetriesPerRequest: 1 },
		});
	}
	async settings(
		session: string,
		workspaceId: string,
		update?: ReturnType<typeof StudioSettings.parse>,
	): Promise<StudioCatalog> {
		const small = false;
		const enabled = allowed(
			process.env.STUDIO_API_ENABLED === "true" &&
				process.env.AI_COST_POLICY === "FREE_ONLY",
			0,
			Number(process.env.STUDIO_AI_LIMIT),
		);
		return this.infra.db.$transaction(async (tx) => {
			const member = await membership(tx, session, workspaceId);
			if (!member) throw new ForbiddenException();
			const cloud = await choices(tx, workspaceId);
			const prior = await tx.workspace.findUniqueOrThrow({
				where: { id: workspaceId },
				select: { studioDefaults: true, studioVersion: true },
			});
			const saved = StudioDefaults.extend({
				disabled: ModelList.default([]),
			}).parse(prior.studioDefaults ?? studioInitial);
			const disabled = update?.disabled ?? saved.disabled;
			const canEdit = ["OWNER", "ADMIN"].includes(member.role);
			if (update) {
				if (!canEdit) throw new ForbiddenException();
				if (
					!enabled ||
					Object.values(update.defaults).some(
						(id) =>
							(id !== "manual" && disabled.includes(id)) ||
							(id !== "manual" && !cloud.includes(id)),
					)
				)
					throw new ConflictException();
				const changed = await tx.workspace.updateMany({
					where: { id: workspaceId, studioVersion: update.version },
					data: {
						studioDefaults: { ...update.defaults, disabled },
						studioVersion: { increment: 1 },
					},
				});
				if (!changed.count) throw new ConflictException();
			}
			return {
				enabled,
				cloud,
				quotas: await modelUsage(this.infra.redis, workspaceId, cloud),
				small,
				canEdit,
				version: update ? update.version + 1 : prior.studioVersion,
				defaults:
					update?.defaults ??
					apiDefaults(StudioDefaults.strip().parse(saved), cloud, disabled),
				disabled,
			};
		});
	}
	private async check(
		session: string,
		workspaceId: string,
		cmd: Pick<StudioCommand, "itemId" | "version">,
	) {
		const db = this.infra.db;
		const member = await membership(db, session, workspaceId);
		if (
			!member ||
			!["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(member.role)
		)
			throw new ForbiddenException();
		const item = await db.plannedItem.findFirst({
			where: {
				workspaceId,
				id: cmd.itemId,
				studioDeletedAt: null,
				channel: {
					workspaceId,
					grants: ["OWNER", "ADMIN"].includes(member.role)
						? undefined
						: { some: { membershipId: member.membershipId, revokedAt: null } },
				},
			},
			select: { version: true },
		});
		if (!item) throw new NotFoundException();
		if (item.version !== cmd.version) throw new ConflictException();
		return member.membershipId;
	}
	async editorial(
		session: string,
		workspaceId: string,
		itemId: string,
		version: number,
		runId?: string,
		start?: EditorialStart,
		pause = false,
	) {
		const actorId = await this.check(session, workspaceId, { itemId, version });
		return editorialJob(
			this.infra,
			this.config.sessionSecret,
			{ session, workspaceId, actorId, itemId, version },
			runId,
			start,
			pause,
		);
	}
	async boards(
		session: string,
		workspaceId: string,
		itemId: string,
		version: number,
	) {
		const author = await this.check(session, workspaceId, { itemId, version });
		return new Boards(
			this.infra.db,
			{ workspaceId, itemId },
			author,
			version,
			this.queue,
			session,
		);
	}
	async plan(
		session: string,
		workspaceId: string,
		itemId: string,
		version: number,
		update?: ReturnType<typeof PlanView.parse>,
	) {
		await this.check(session, workspaceId, { itemId, version });
		const where = { workspaceId, id: itemId, version, studioDeletedAt: null };
		if (update) {
			const result = await this.infra.db.plannedItem.updateMany({
				where: { ...where, planVersion: update.revision },
				data: { studioPlan: update.plan ?? {}, planVersion: { increment: 1 } },
			});
			if (!result.count) throw new ConflictException();
		}
		const row = await this.infra.db.plannedItem.findFirst({
			where,
			select: { studioPlan: true, planVersion: true },
		});
		if (!row) throw new ConflictException();
		return PlanView.parse({
			revision: row.planVersion,
			plan:
				row.studioPlan && Object.keys(row.studioPlan).length
					? row.studioPlan
					: null,
		});
	}
	async run(
		session: string,
		workspace: string,
		cmd: StudioCommand | ReturnType<typeof PlaygroundCommand.parse>,
	): Promise<ReturnType<typeof PlaygroundResponse.parse>> {
		const authorize = async () =>
			!("itemId" in cmd)
				? (await this.connections.admin(session, workspace)).membershipId
				: this.check(session, workspace, cmd);
		const user = await authorize();
		const wrap = (output: StudioResult, ms = 0, tokens?: number) =>
			PlaygroundResponse.parse({ output, ms, tokens, cost: 0 });
		const config = await this.settings(session, workspace);
		const model = cmd.model;
		if (
			!config.enabled ||
			!model ||
			!config.cloud.includes(model) ||
			config.disabled?.includes(model)
		)
			return wrap({ task: "error", reason: "NEEDS_CONFIGURATION" });
		if (!cmd.consent) throw new ForbiddenException();
		const limit = Number(process.env.STUDIO_AI_LIMIT);
		const cloud = await this.connections.resolve(workspace, model);
		const ledger = slots(
			this.infra.redis,
			workspace,
			user,
			cmd.runId,
			`cloud:${workspace}:${model}`,
		);
		const history =
			"itemId" in cmd
				? studioHistory(
						this.infra.db,
						this.config.sessionSecret,
						workspace,
						user,
						cmd,
					)
				: undefined;
		await history?.verifySkill();
		const hash = createHash("sha256").update(JSON.stringify(cmd)).digest("hex");
		const decision = (await history?.exists())
			? await ledger.replay(hash)
			: await ledger.reserve(hash, limit, model);
		if (decision === "CONFLICT") throw new ConflictException();
		if (decision === "BUSY" || decision === "WAITING_QUOTA")
			return wrap({ task: "error", reason: decision });
		if (decision !== "GO") {
			const old = JSON.parse(decision);
			return old.output
				? PlaygroundResponse.parse(old)
				: wrap(StudioResult.parse(old));
		}
		const start = Date.now();
		let result: StudioResult;
		let summary: Awaited<ReturnType<typeof generate>>["summary"];
		let tokens: number | undefined;
		try {
			if ((await authorize()) !== user) throw new ForbiddenException();
			const response = await generate(cmd, {
				...cloud,
				beforeSend: history?.beforeSend,
			});
			result = StudioResult.parse(response.result);
			tokens = response.tokens;
			summary = response.summary;
		} catch {
			result = { task: "error", reason: "UNAVAILABLE" };
		}
		const reply = wrap(
			result,
			Date.now() - start,
			Number.isSafeInteger(tokens) && Number(tokens) >= 0 ? tokens : undefined,
		);
		try {
			await history?.finish(result, reply.ms, reply.tokens, summary);
			const cap = modelWindow(workspace, model);
			if (
				cap &&
				result.task === "error" &&
				(result.reason === "WAITING_QUOTA" || result.reason === "UNAVAILABLE")
			)
				await this.infra.redis.set(cap.pause, "1", "EX", 60);
		} finally {
			await ledger.finish(JSON.stringify(reply), tokens);
		}
		Logger.log(
			JSON.stringify({
				runId: cmd.runId,
				task: cmd.task,
				model,
				adapter: cloud.provider,
				tokens,
				apiCost: 0,
				ms: Date.now() - start,
				state: result.task === "error" ? result.reason : "ok",
			}),
		);
		if ((await authorize()) !== user) throw new ForbiddenException();
		return reply;
	}
}
@Controller("workspaces/:workspaceId/studio-ai")
class StudioController {
	constructor(
		@Inject(VideoSkillsService) private skills: VideoSkillsService,
		@Inject(SpeechService) private speech: SpeechService,
		@Inject(AuthService) private auth: AuthService,
		@Inject(Gateway) private gateway: Gateway,
		@Inject(Providers) private connections: Providers,
	) {}
	@Get("video-skills")
	@Header("Cache-Control", "private, no-store")
	async videoSkills(@Req() req: Request, @Param("workspaceId") ws: string) {
		return this.skills.library((await this.auth.current(req)).id, ws);
	}
	@Post("video-skills")
	@Header("Cache-Control", "private, no-store")
	@HttpCode(200)
	async saveVideoSkill(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		return this.skills.library(
			(await this.auth.current(req)).id,
			ws,
			parse(VideoSkillAction, body),
		);
	}
	@Get("speech/vieneu/:voiceId/sample")
	@Header("Cache-Control", "private, max-age=600")
	async sample(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("voiceId") id: string,
	) {
		await this.connections.admin((await this.auth.current(req)).id, ws);
		return vieNeuSample(id);
	}
	@Get("speech/vieneu")
	@Header("Cache-Control", "private, no-store")
	async vieNeu(@Req() req: Request, @Param("workspaceId") ws: string) {
		await this.connections.admin((await this.auth.current(req)).id, ws);
		return vieNeuCatalog();
	}
	@Get("board/:item/:version/speech")
	@Header("Cache-Control", "private, no-store")
	async speechRoute(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
	) {
		await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return this.speech.route(ws);
	}
	@Get("speech")
	@Header("Cache-Control", "private, no-store")
	async speechSettings(@Req() req: Request, @Param("workspaceId") ws: string) {
		return this.speech.settings(await this.auth.current(req), ws);
	}
	@Post("speech")
	@Header("Cache-Control", "private, no-store")
	@HttpCode(200)
	async saveSpeech(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		return this.speech.settings(
			await this.auth.current(req),
			ws,
			parse(SpeechAction, body),
		);
	}
	@Post("speech/preview")
	@Header("Cache-Control", "private, no-store")
	@HttpCode(200)
	async previewSpeech(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		const actor = await this.auth.current(req);
		await this.connections.admin(actor.id, ws);
		const { runId, selection } = parse(SpeechPreview, body);
		const result = await this.speech.speak(
			ws,
			actor.userId,
			runId,
			speechSample,
			undefined,
			selection,
		);
		await this.connections.admin(actor.id, ws);
		return result;
	}
	@Post("board/:item/:version/speech")
	@Header("Cache-Control", "private, no-store")
	@HttpCode(200)
	async voiceShot(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		const actor = await this.auth.current(req);
		await this.gateway.boards(actor.id, ws, item, version);
		const cmd = parse(SpeechShot, body);
		if (cmd.confirmVieNeuTokens) await this.connections.admin(actor.id, ws);
		const data = await this.speech.speak(
			ws,
			actor.userId,
			cmd.runId,
			cmd.text,
			cmd.skill,
			undefined,
			cmd.route,
			cmd.confirmVieNeuTokens,
		);
		const repo = await this.gateway.boards(actor.id, ws, item, version);
		return repo.uploadVoice(data);
	}
	@Get("providers")
	@Header("Cache-Control", "private, no-store")
	async providers(@Req() req: Request, @Param("workspaceId") ws: string) {
		return ProviderView.parse(
			await this.connections.view((await this.auth.current(req)).id, ws),
		);
	}
	@Post("providers/probe")
	@Header("Cache-Control", "private, no-store")
	@HttpCode(200)
	async probe(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		return ProbeResult.parse(
			await this.connections.probe(
				(await this.auth.current(req)).id,
				ws,
				parse(ModelProbe, body),
			),
		);
	}
	@Post("providers")
	@Header("Cache-Control", "private, no-store")
	@HttpCode(200)
	async manage(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		const actor = await this.auth.current(req);
		return ProviderView.parse(
			await this.connections.change(
				actor.id,
				ws,
				parse(ProviderAction, body),
				actor.userId,
			),
		);
	}
	@Get("board/:item/:version/editorial")
	@Header("Cache-Control", "private, no-store")
	async editorialState(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Query("runId", new ParseUUIDPipe({ optional: true })) runId?: string,
	) {
		return this.gateway.editorial(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
			runId,
		);
	}
	@Post("board/:item/:version/editorial/:runId/pause")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async pauseEditorial(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Param("runId", ParseUUIDPipe) runId: string,
	) {
		return this.gateway.editorial(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
			runId,
			undefined,
			true,
		);
	}
	@Post("board/:item/:version/editorial")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async startEditorial(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Body() body: unknown,
	) {
		const start = parse(EditorialStart, body);
		return this.gateway.editorial(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
			start.runId,
			start,
		);
	}
	@Get("board/:item/:version")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async readBoard(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Query("revision", new ParseIntPipe({ optional: true })) revision?: number,
	) {
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return repo.read(revision);
	}
	@Get("board/:item/:version/series")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async listBoardSeries(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
	) {
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return repo.series();
	}
	@Get("board/:item/:version/render/:revision/file")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async renderFile(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("revision", ParseIntPipe) revision: number,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
	) {
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return new StreamableFile(await repo.file(revision), {
			type: "video/mp4",
			disposition: "attachment; filename=nextsocial.mp4",
		});
	}
	@Get("board/:item/:version/render/:revision")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async renderStatus(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("revision", ParseIntPipe) revision: number,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
	) {
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return repo.render(revision, false);
	}
	@Post("board/:item/:version/render/:revision")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async startRender(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("revision", ParseIntPipe) revision: number,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
	) {
		this.auth.assertMutation(req);
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		parse(BoardRenderRequest, req.body);
		return repo.render(revision, true);
	}
	@Get("board/:item/:version/clip/:digest")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async readClip(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("digest") digest: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
	) {
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return new StreamableFile(
			await repo.clip(parse(BoardAsset, { digest }).digest),
			{ type: "video/mp4" },
		);
	}
	@Post("board/:item/:version/clip")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async addClip(
		@Req() req: Request,
		@Param("workspaceId") ws: string,

		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
	) {
		this.auth.assertMutation(req);
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return repo.uploadClip(await normalize(req));
	}
	@Get("board/:item/:version/manifest/:revision")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async boardManifest(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("revision", ParseIntPipe) revision: number,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
	) {
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return repo.manifest(revision);
	}
	@Post("board/:item/:version")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async saveBoard(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return repo.save(parse(BoardSave, body));
	}
	@Post("board/:item/:version/image")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async uploadBoard(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return repo.upload(parse(BoardImage, body));
	}
	@Get("board/:item/:version/image/:digest")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async imageBoard(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Param("digest") digest: string,
	) {
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return repo.image(parse(BoardAsset, { digest }).digest);
	}
	@Post("board/:item/:version/voice")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async uploadVoice(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return repo.uploadVoice(parse(BoardVoice, body));
	}
	@Get("board/:item/:version/voice/:digest")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async readVoice(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Param("digest") digest: string,
	) {
		const repo = await this.gateway.boards(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
		return repo.voice(parse(BoardAsset, { digest }).digest);
	}
	@Get("plan/:item/:version")
	@Header("Cache-Control", "private, no-store")
	async readPlan(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
	) {
		return this.gateway.plan(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
		);
	}
	@Post("plan/:item/:version")
	@HttpCode(200)
	async writePlan(
		@Req() req: Request,
		@Param("workspaceId") ws: string,
		@Param("item", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		return this.gateway.plan(
			(await this.auth.current(req)).id,
			ws,
			item,
			version,
			parse(PlanView, body),
		);
	}
	@Post("playground")
	@HttpCode(200)
	@Header("Cache-Control", "private, no-store")
	async playground(
		@Req() req: Request,
		@Param("workspaceId") workspace: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		const command = parse(PlaygroundCommand, body);
		return this.gateway.run(
			(await this.auth.current(req)).id,
			workspace,
			command,
		);
	}
	@Get("models")
	@Header("Cache-Control", "private, no-store")
	async models(@Req() req: Request, @Param("workspaceId") workspace: string) {
		return this.gateway.settings((await this.auth.current(req)).id, workspace);
	}
	@Post("models")
	@HttpCode(200)
	async defaults(
		@Req() req: Request,
		@Param("workspaceId") workspace: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		return this.gateway.settings(
			(await this.auth.current(req)).id,
			workspace,
			parse(StudioSettings, body),
		);
	}
	@Post()
	@HttpCode(200)
	async run(
		@Req() req: Request,
		@Param("workspaceId") workspace: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		return (
			await this.gateway.run(
				(
					await this.auth.current(req)
				).id,
				workspace,
				parse(StudioCommand, body),
			)
		).output;
	}
}
@Module({
	imports: [InfrastructureModule, AuthModule],
	providers: [VideoSkillsService, Gateway, Providers, SpeechService],
	controllers: [StudioController],
})
export class AiModule {}
