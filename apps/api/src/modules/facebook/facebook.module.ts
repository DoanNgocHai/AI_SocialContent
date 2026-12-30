import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
	BadRequestException,
	Body,
	ConflictException,
	Controller,
	ForbiddenException,
	Get,
	HttpCode,
	Inject,
	Injectable,
	Module,
	Param,
	Post,
	Query,
	Req,
	Res,
	ServiceUnavailableException,
} from "@nestjs/common";
import { FacebookPages, FacebookSelect } from "@ns/contracts";
import { membership } from "@ns/database";
import type { Request, Response } from "express";
import {
	ApiConfig,
	Infrastructure,
	InfrastructureModule,
} from "../../infrastructure/infrastructure.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { AuthService } from "../auth/auth.service.js";
import { parse } from "../catalog/catalog.input.js";
import {
	callbackPath,
	discover,
	facebookConfig,
	loginUrl,
	open,
	type Page,
	seal,
} from "./meta.js";

const pendingKey = (sessionId: string, workspaceId: string) =>
	`facebook:pages:${sessionId}:${workspaceId}`;
function configured() {
	const config = facebookConfig();
	if (!config) throw new ServiceUnavailableException();
	return config;
}
const cookie = "ns_facebook_flow";
const lifetime = 600;
const random = () => randomBytes(32).toString("hex");
const key = (state: string, binding: string) =>
	"oauth:facebook:" +
	createHash("sha256")
		.update(state + binding)
		.digest("hex");

@Injectable()
class FacebookFlow {
	constructor(@Inject(Infrastructure) private infra: Infrastructure) {}
	async authorize(sessionId: string, workspaceId: string) {
		const member = await membership(this.infra.db, sessionId, workspaceId);
		if (!member || !["OWNER", "ADMIN"].includes(member.role))
			throw new ForbiddenException();
	}
	async start(
		sessionId: string,
		workspaceId: string,
		binding: string,
		live = false,
	) {
		await this.authorize(sessionId, workspaceId);
		const state = random();
		const stored = await this.infra.redis.set(
			key(state, binding),
			JSON.stringify({ sessionId, workspaceId, live }),
			"EX",
			lifetime,
			"NX",
		);
		if (!stored) throw new ServiceUnavailableException();
		return state;
	}
	async finish(state: string, binding: string) {
		const entry = await this.infra.redis.getdel(key(state, binding));
		if (!entry) throw new ForbiddenException();
		const { sessionId, workspaceId, live } = JSON.parse(entry);
		await this.authorize(sessionId, workspaceId);
		return { sessionId, workspaceId, live };
	}
	async stage(sessionId: string, workspaceId: string, code: string) {
		const config = configured();
		const { pages, status } = await discover(config, code);
		await this.authorize(sessionId, workspaceId);
		const context = pendingKey(sessionId, workspaceId);
		await this.infra.redis.set(
			context,
			seal(config.key, context, JSON.stringify({ selection: random(), pages })),
			"EX",
			600,
		);
		return status;
	}
	async pending(sessionId: string, workspaceId: string) {
		const context = pendingKey(sessionId, workspaceId);
		const value = await this.infra.redis.get(context);
		if (!value || !facebookConfig()) return null;
		return {
			value,
			...(JSON.parse(open(configured().key, context, value)) as {
				selection: string;
				pages: Page[];
			}),
		};
	}
	async pages(sessionId: string, workspaceId: string) {
		await this.authorize(sessionId, workspaceId);
		const pending = await this.pending(sessionId, workspaceId);
		const linked = await this.infra.db.facebookPage.findMany({
			where: { workspaceId },
			select: { pageId: true, name: true },
			orderBy: { name: "asc" },
		});
		return FacebookPages.parse({
			enabled: !!facebookConfig(),
			available: pending?.pages.map(({ id, name }) => ({ id, name })) ?? [],
			selection: pending?.selection ?? null,
			linked: linked.map(({ pageId, name }) => ({ id: pageId, name })),
		});
	}
	async select(
		session: { id: string; userId: string },
		workspaceId: string,
		body: unknown,
	) {
		const input = parse(FacebookSelect, body);
		await this.authorize(session.id, workspaceId);
		const pending = await this.pending(session.id, workspaceId);
		const page = pending?.pages.find((p) => p.id === input.id);
		if (!page || pending?.selection !== input.selection)
			throw new ConflictException();
		const context = pendingKey(session.id, workspaceId);
		const claimed = await this.infra.redis.set(
			`${context}:${input.selection}`,
			"1",
			"EX",
			600,
			"NX",
		);
		if (!claimed) throw new ConflictException();
		const config = configured();
		const key = { workspaceId, pageId: page.id };
		const credential = seal(
			config.key,
			JSON.stringify([workspaceId, page.id]),
			page.token,
		);
		await this.infra.db.$transaction(
			async (tx) => {
				const member = await membership(tx, session.id, workspaceId);
				if (!member || !["OWNER", "ADMIN"].includes(member.role))
					throw new ForbiddenException();
				const values = { credential, name: page.name, linkedAt: new Date() };
				await tx.facebookPage.upsert({
					where: { workspaceId_pageId: key },
					create: { ...key, ...values },
					update: {
						...values,
						linkVersion: randomUUID(),
						checkedAt: null,
						avatarUrl: null,
						syncIssue: null,
					},
				});
				const channel = {
					workspaceId,
					platform: "facebook" as const,
					externalId: page.id,
				};
				await tx.channel.upsert({
					where: { workspaceId_platform_externalId: channel },
					create: { ...channel, name: page.name.slice(0, 120) },
					update: {},
				});
				await tx.auditEvent.create({
					data: {
						workspaceId,
						actorId: session.userId,
						action: "facebook.link",
						resourceId: page.id,
					},
				});
			},
			{ isolationLevel: "Serializable" },
		);
		await this.infra.redis.eval(
			"if redis.call('get',KEYS[1]) == ARGV[1] then return redis.call('del',KEYS[1]) end return 0",
			1,
			context,
			pending.value,
		);
		return { id: page.id, name: page.name };
	}
}
@Controller()
class FacebookController {
	constructor(
		@Inject(AuthService) private auth: AuthService,
		@Inject(ApiConfig) private config: ApiConfig,
		@Inject(FacebookFlow) private flow: FacebookFlow,
	) {}
	@Get("workspaces/:workspaceId/oauth/facebook/pages")
	async pages(@Req() req: Request, @Param("workspaceId") workspaceId: string) {
		return this.flow.pages((await this.auth.current(req)).id, workspaceId);
	}
	@Post("workspaces/:workspaceId/oauth/facebook/select")
	@HttpCode(200)
	async select(
		@Req() req: Request,
		@Param("workspaceId") workspaceId: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		return this.flow.select(await this.auth.current(req), workspaceId, body);
	}
	@Post("workspaces/:workspaceId/oauth/facebook/connect")
	@HttpCode(200)
	async connect(
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
		@Param("workspaceId") workspaceId: string,
	) {
		this.auth.assertMutation(req);
		const session = await this.auth.current(req);
		await this.flow.authorize(session.id, workspaceId);
		const config = configured();
		const binding = random();
		const state = await this.flow.start(session.id, workspaceId, binding, true);
		res.cookie(cookie, binding, {
			httpOnly: true,
			sameSite: "lax",
			secure: true,
			path: callbackPath,
			maxAge: lifetime * 1000,
		});
		return { url: loginUrl(config, state) };
	}
	@Post("workspaces/:workspaceId/oauth/facebook/start")
	@HttpCode(200)
	async start(
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
		@Param("workspaceId") workspaceId: string,
	) {
		this.auth.assertMutation(req);
		const session = await this.auth.current(req);
		const binding = random();
		const state = await this.flow.start(session.id, workspaceId, binding);
		res.cookie(cookie, binding, {
			httpOnly: true,
			sameSite: "lax",
			secure: this.config.origin.startsWith("https:"),
			path: callbackPath,
			maxAge: lifetime * 1000,
		});
		return { state };
	}
	@Get("oauth/facebook/callback")
	async callback(
		@Req() req: Request,
		@Query() query: Record<string, unknown>,
		@Res({ passthrough: true }) res: Response,
	) {
		res.set("Referrer-Policy", "no-referrer");
		const { state, error, code } = query;
		if (typeof state !== "string" || !/^[a-f0-9]{64}$/.test(state))
			throw new BadRequestException();
		const denied = error === "access_denied" && code === undefined;
		const received =
			typeof code === "string" &&
			code.length > 0 &&
			code.length <= 4096 &&
			error === undefined;
		if (!denied && !received) throw new BadRequestException();
		const binding = req.headers.cookie?.match(
			/(?:^|;\s*)ns_facebook_flow=([a-f0-9]{64})(?:;|$)/,
		)?.[1];
		if (!binding) throw new ForbiddenException();
		const flow = await this.flow.finish(state, binding);
		res.clearCookie(cookie, {
			path: callbackPath,
			httpOnly: true,
			sameSite: "lax",
			secure: this.config.origin.startsWith("https:"),
		});
		if (flow.live) {
			const target = new URL(
				`/workspaces/${encodeURIComponent(flow.workspaceId)}/operations`,
				this.config.origin,
			);
			let result = "denied";
			if (received) {
				try {
					result = await this.flow.stage(
						flow.sessionId,
						flow.workspaceId,
						code,
					);
				} catch {
					result = "failed";
				}
			}
			target.searchParams.set("facebook", result);
			res.redirect(303, target.href);
			return;
		}
		return { status: denied ? "DENIED" : "CODE_RECEIVED" };
	}
}
@Module({
	imports: [InfrastructureModule, AuthModule],
	providers: [FacebookFlow],
	controllers: [FacebookController],
})
export class FacebookModule {}
