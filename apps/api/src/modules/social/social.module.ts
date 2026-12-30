import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
	Body,
	ConflictException,
	Controller,
	ForbiddenException,
	Get,
	HttpCode,
	Inject,
	Injectable,
	Module,
	NotFoundException,
	Param,
	Post,
	Req,
	Res,
	ServiceUnavailableException,
} from "@nestjs/common";
import {
	LinkAction,
	SocialAccount,
	SocialAccounts,
	SocialSelection,
} from "@ns/contracts";
import { membership, type Prisma } from "@ns/database";
import type { Request, Response } from "express";
import {
	ApiConfig,
	Infrastructure,
	InfrastructureModule,
} from "../../infrastructure/infrastructure.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { AuthService } from "../auth/auth.service.js";
import { parse } from "../catalog/catalog.input.js";
import { open, seal } from "../facebook/meta.js";
import { LinksService } from "./links.service.js";
import {
	authorize,
	config,
	exchange,
	GrantError,
	type Provider,
	path,
} from "./providers.js";

function platform(value: string): Provider {
	if (value === "youtube" || value === "tiktok") return value;
	throw new NotFoundException();
}
const random = () => randomBytes(32).toString("hex");
const stateKey = (p: Provider, state: string, binding: string) =>
	`oauth:${p}:${createHash("sha256")
		.update(state + binding)
		.digest("hex")}`;
const pendingKey = (p: Provider, workspace: string, session: string) =>
	`selection:${p}:${workspace}:${session}`;
type Pending = Awaited<ReturnType<typeof exchange>> & { selection: string };
const route = "workspaces/:workspaceId/integrations/:provider";

@Injectable()
class SocialService {
	constructor(@Inject(Infrastructure) private infra: Infrastructure) {}
	async admin(
		session: string,
		workspace: string,
		db: Prisma.TransactionClient = this.infra.db,
	) {
		const member = await membership(db, session, workspace);
		if (!member || !["OWNER", "ADMIN"].includes(member.role))
			throw new ForbiddenException();
	}
	async start(p: Provider, workspace: string, session: string, res: Response) {
		await this.admin(session, workspace);
		const c = config(p);
		if (!c) throw new ServiceUnavailableException();
		const state = random(),
			binding = random(),
			verifier = random();
		const key = stateKey(p, state, binding);
		await this.infra.redis.set(
			key,
			seal(c.key, key, JSON.stringify({ session, workspace, verifier })),
			"EX",
			600,
		);
		res.cookie("ns_social", binding, {
			httpOnly: true,
			secure: c.redirect.startsWith("https:"),
			sameSite: "lax",
			path: path(p),
			maxAge: 600000,
		});
		return { url: authorize(c, state, verifier) };
	}
	async complete(p: Provider, req: Request) {
		const { state, code, error } = req.query;
		const binding = req.headers.cookie?.match(
			/(?:^|;\s*)ns_social=([a-f0-9]{64})(?:;|$)/,
		)?.[1];
		const c = config(p);
		if (
			!c ||
			!binding ||
			typeof state !== "string" ||
			!/^[a-f0-9]{64}$/.test(state)
		)
			throw new ForbiddenException();
		const key = stateKey(p, state, binding);
		const raw = await this.infra.redis.getdel(key);
		if (!raw) throw new ForbiddenException();
		const { workspace, session, verifier } = JSON.parse(open(c.key, key, raw));
		await this.admin(session, workspace);
		const context = pendingKey(p, workspace, session);
		if (error || typeof code !== "string" || !code || code.length > 4096)
			return {
				workspace,
				status:
					error === "access_denied"
						? "denied"
						: p === "tiktok"
							? "callback_error"
							: "failed",
			};
		try {
			const grant = await exchange(c, code, verifier);
			await this.admin(session, workspace);
			for (const account of grant.accounts) SocialAccount.parse(account);
			const value = seal(
				c.key,
				context,
				JSON.stringify({ ...grant, selection: random() }),
			);
			await this.infra.redis.set(context, value, "EX", 600);
			return { workspace, status: grant.accounts.length ? "select" : "empty" };
		} catch (cause) {
			const status =
				p !== "tiktok"
					? "failed"
					: cause instanceof GrantError
						? `oauth_${cause.reason}`
						: "local_error";
			return { workspace, status };
		}
	}
	async list(p: Provider, workspaceId: string, session: string) {
		await this.admin(session, workspaceId);
		const c = config(p);
		const context = pendingKey(p, workspaceId, session);
		const raw = await this.infra.redis.get(context);
		const pending: Pending | null =
			c && raw ? JSON.parse(open(c.key, context, raw)) : null;
		const linked = await this.infra.db.socialAccount.findMany({
			where: { workspaceId, provider: p },
			select: { externalId: true, name: true },
		});
		return SocialAccounts.parse({
			enabled: !!c,
			available: pending?.accounts ?? [],
			selection: pending?.selection ?? null,
			linked: linked.map((row) => ({ id: row.externalId, name: row.name })),
		});
	}
	async select(
		p: Provider,
		workspaceId: string,
		actor: { id: string; userId: string },
		body: unknown,
	) {
		await this.admin(actor.id, workspaceId);
		const input = parse(SocialSelection, body);
		const c = config(p);
		const context = pendingKey(p, workspaceId, actor.id);
		const raw = await this.infra.redis.get(context);
		if (!raw || !c) throw new ConflictException();
		const pending: Pending = JSON.parse(open(c.key, context, raw));
		const account = pending.accounts.find((a) => a.id === input.id);
		if (
			!account ||
			input.selection !== pending.selection ||
			pending.expiresAt <= Date.now()
		)
			throw new ConflictException();
		const claimed = await this.infra.redis.eval(
			"if redis.call('get',KEYS[1]) == ARGV[1] then return redis.call('del',KEYS[1]) end return 0",
			1,
			context,
			raw,
		);
		if (!claimed) throw new ConflictException();
		const externalId = account.id;
		const key = { workspaceId, provider: p, externalId };
		const credential = seal(
			c.key,
			JSON.stringify([workspaceId, p, externalId]),
			JSON.stringify(pending.credential),
		);
		await this.infra.db.$transaction(
			async (tx) => {
				await this.admin(actor.id, workspaceId, tx);
				const values = {
					credential,
					name: account.name,
					expiresAt: new Date(pending.expiresAt),
				};
				await tx.socialAccount.upsert({
					where: { workspaceId_provider_externalId: key },
					create: { ...key, ...values },
					update: {
						...values,
						linkVersion: randomUUID(),
						checkedAt: null,
						avatarUrl: null,
						syncIssue: null,
					},
				});
				const channel = { workspaceId, platform: p, externalId };
				await tx.channel.upsert({
					where: { workspaceId_platform_externalId: channel },
					create: { ...channel, name: account.name.slice(0, 120) },
					update: {},
				});
				await tx.auditEvent.create({
					data: {
						workspaceId,
						actorId: actor.userId,
						action: `${p}.link`,
						resourceId: externalId,
					},
				});
			},
			{ isolationLevel: "Serializable" },
		);
		return account;
	}
}

@Controller()
class SocialController {
	constructor(
		@Inject(AuthService) private auth: AuthService,
		@Inject(SocialService) private service: SocialService,
		@Inject(LinksService) private links: LinksService,
		@Inject(ApiConfig) private settings: ApiConfig,
	) {}
	@Post("workspaces/:workspaceId/channel-links")
	@HttpCode(200)
	async manage(
		@Req() req: Request,
		@Param("workspaceId") workspace: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		return this.links.change(
			await this.auth.current(req),
			workspace,
			parse(LinkAction, body),
		);
	}
	@Get(`${route}/accounts`)
	async list(
		@Req() req: Request,
		@Param() params: { provider: string; workspaceId: string },
	) {
		return this.service.list(
			platform(params.provider),
			params.workspaceId,
			(await this.auth.current(req)).id,
		);
	}
	@Post(`${route}/connect`)
	@HttpCode(200)
	async start(
		@Req() req: Request,
		@Param() params: { provider: string; workspaceId: string },
		@Res({ passthrough: true }) res: Response,
	) {
		this.auth.assertMutation(req);
		return this.service.start(
			platform(params.provider),
			params.workspaceId,
			(await this.auth.current(req)).id,
			res,
		);
	}
	@Post(`${route}/select`)
	@HttpCode(200)
	async select(
		@Req() req: Request,
		@Param() params: { provider: string; workspaceId: string },
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		return this.service.select(
			platform(params.provider),
			params.workspaceId,
			await this.auth.current(req),
			body,
		);
	}
	@Get("integrations/:provider/callback")
	async callback(
		@Req() req: Request,
		@Param("provider") provider: string,
		@Res() res: Response,
	) {
		res.set("Referrer-Policy", "no-referrer");
		const p = platform(provider);
		const { workspace, status } = await this.service.complete(p, req);
		res.clearCookie("ns_social", { path: path(p) });
		const target = new URL(
			`/workspaces/${encodeURIComponent(workspace)}/operations`,
			this.settings.origin,
		);
		target.searchParams.set(p, status);
		res.redirect(303, target.href);
	}
}
@Module({
	imports: [AuthModule, InfrastructureModule],
	providers: [SocialService, LinksService],
	controllers: [SocialController],
})
export class SocialModule {}
