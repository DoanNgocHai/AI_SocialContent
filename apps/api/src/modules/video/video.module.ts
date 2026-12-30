import { randomUUID } from "node:crypto";
import {
	Body,
	Controller,
	ForbiddenException,
	Get,
	HttpCode,
	Inject,
	Injectable,
	Module,
	NotFoundException,
	type OnModuleDestroy,
	Param,
	Post,
	Req,
	Res,
	ServiceUnavailableException,
	UnprocessableEntityException,
} from "@nestjs/common";
import { storyboard, VideoJob, VideoTarget, VideoTicket } from "@ns/contracts";
import { approvedVideo, membership } from "@ns/database";
import { Queue } from "bullmq";
import type { Request, Response } from "express";
import {
	ApiConfig,
	Infrastructure,
	InfrastructureModule,
} from "../../infrastructure/infrastructure.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { AuthService } from "../auth/auth.service.js";
import { parse } from "../catalog/catalog.input.js";
import { listVideos } from "./library.repository.js";

@Injectable()
class VideoService implements OnModuleDestroy {
	readonly queue: Queue;
	constructor(
		@Inject(Infrastructure) private infra: Infrastructure,
		@Inject(ApiConfig) config: ApiConfig,
	) {
		this.queue = new Queue("ns-video", {
			connection: { url: config.settings.REDIS_URL, maxRetriesPerRequest: 1 },
		});
	}
	onModuleDestroy() {
		return this.queue.close();
	}
	async authorize(target: VideoJob) {
		const source = await approvedVideo(this.infra.db, target);
		if (!source) throw new NotFoundException();
		return source;
	}
	async start(target: VideoJob) {
		const source = await this.authorize(target);
		if (
			!source.revision.sceneKeys.length &&
			storyboard(source.revision.text).length > 30
		)
			throw new UnprocessableEntityException();
		const id = randomUUID();
		await this.queue.add("render", target, {
			jobId: id,
			attempts: 2,
			backoff: { type: "fixed", delay: 1000 },
			removeOnComplete: { age: 3600, count: 30 },
			removeOnFail: { age: 3600, count: 30 },
		});
		return { id };
	}
	library(workspaceId: string, sessionId: string) {
		return this.infra.db.$transaction(
			async (tx) => {
				const member = await membership(tx, sessionId, workspaceId);
				if (
					!member ||
					!["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(member.role)
				)
					throw new ForbiddenException();
				return listVideos(
					tx,
					workspaceId,
					member.membershipId,
					["OWNER", "ADMIN"].includes(member.role),
				);
			},
			{ isolationLevel: "RepeatableRead" },
		);
	}
	async prepared(
		workspaceId: string,
		sessionId: string,
		slotId: string,
		kind: string,
	) {
		return this.infra.db.$transaction(
			async (tx) => {
				const slot = await tx.plannedSlot.findFirst({
					where: {
						workspaceId,
						slotId,
						preparedAt: { not: null },
						confirmedAt: null,
					},
				});
				if (!slot) throw new NotFoundException();
				const source = await approvedVideo(tx, {
					...slot,
					at: slot.at.toISOString(),
					sessionId,
				});
				if (!source) throw new NotFoundException();
				const name = `${source.channel.platform}-${slot.itemId}-v${slot.version}`;
				if (kind === "caption")
					return {
						name: `${name}.txt`,
						body: `${source.revision.title}\n\n${source.revision.text}\n`,
					};
				if (kind !== "video") throw new NotFoundException();
				const video = await tx.preparedVideo.findUnique({
					where: {
						workspaceId_itemId_version: {
							workspaceId,
							itemId: slot.itemId,
							version: slot.version,
						},
					},
				});
				if (!video) throw new NotFoundException();
				return { name: `${name}.mp4`, body: Buffer.from(video.file) };
			},
			{ isolationLevel: "RepeatableRead" },
		);
	}
	async lookup(id: string, workspaceId: string, sessionId: string) {
		const job = await this.queue.getJob(parse(VideoTicket, { id }).id);
		if (
			!job ||
			job.data.workspaceId !== workspaceId ||
			job.data.sessionId !== sessionId
		)
			throw new NotFoundException();
		const source = await this.authorize(VideoJob.parse(job.data));
		return { job, source };
	}
}

@Controller("workspaces/:workspaceId/video-exports")
class VideoController {
	constructor(
		@Inject(AuthService) private auth: AuthService,
		@Inject(VideoService) private video: VideoService,
	) {}
	@Post() @HttpCode(202) async start(
		@Req() req: Request,
		@Param("workspaceId") workspaceId: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		const { id: sessionId } = await this.auth.current(req);
		return this.video.start({
			...parse(VideoTarget, body),
			workspaceId,
			sessionId,
		});
	}
	@Get("library") async library(
		@Req() req: Request,
		@Param("workspaceId") workspaceId: string,
	) {
		const session = await this.auth.current(req);
		return this.video.library(workspaceId, session.id);
	}
	@Get("scheduled/:id/:kind") async scheduled(
		@Req() req: Request,
		@Res() res: Response,
		@Param("workspaceId") workspaceId: string,
		@Param("id") id: string,
		@Param("kind") kind: string,
	) {
		const session = await this.auth.current(req);
		const file = await this.video.prepared(
			workspaceId,
			session.id,
			parse(VideoTicket, { id }).id,
			kind,
		);
		return res.attachment(file.name).send(file.body);
	}
	@Get(":id") async status(
		@Req() req: Request,
		@Param("workspaceId") workspaceId: string,
		@Param("id") id: string,
	) {
		const { job } = await this.video.lookup(
			id,
			workspaceId,
			(await this.auth.current(req)).id,
		);
		const state = await job.getState();
		// Only send validated scene numbers to the client, never raw worker errors.
		const scenes =
			state === "failed" &&
			/^SCENE_RENDER_FAILED:([1-6](?:,[1-6]){0,5})$/.exec(
				job.failedReason ?? "",
			);
		return {
			...(scenes ? { failedScenes: scenes[1].split(",").map(Number) } : {}),
			state:
				state === "completed"
					? "ready"
					: state === "failed"
						? "failed"
						: state === "active"
							? "rendering"
							: "waiting",
		};
	}
	@Get(":id/files/:kind") async file(
		@Req() req: Request,
		@Res() res: Response,
		@Param("workspaceId") workspaceId: string,
		@Param("id") id: string,
		@Param("kind") kind: string,
	) {
		const { job, source } = await this.video.lookup(
			id,
			workspaceId,
			(await this.auth.current(req)).id,
		);
		if (kind !== "video" && kind !== "caption") throw new NotFoundException();
		if ((await job.getState()) !== "completed")
			throw new ServiceUnavailableException();
		const stem = `${source.channel.platform}-${job.data.itemId}-v${job.data.version}`;
		if (kind === "caption")
			return res
				.attachment(`${stem}.txt`)
				.send(`${source.revision.title}\n\n${source.revision.text}\n`);
		return res
			.attachment(`${stem}.mp4`)
			.send(Buffer.from(job.returnvalue.video, "base64"));
	}
}
@Module({
	imports: [InfrastructureModule, AuthModule],
	providers: [VideoService],
	controllers: [VideoController],
})
export class VideoModule {}
