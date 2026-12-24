import "reflect-metadata";
import { randomBytes, randomUUID, createHmac } from "node:crypto";
import {
	Module,
	Controller,
	Get,
	Post,
	Delete,
	Body,
	HttpCode,
	Req,
	Res,
	Param,
	Query,
	ForbiddenException,
	UnauthorizedException,
	UnprocessableEntityException,
	HttpException,
	Logger,
} from "@nestjs/common";
import { APP_GUARD, NestFactory } from "@nestjs/core";
import {
	ThrottlerModule,
	ThrottlerGuard,
	Throttle,
	SkipThrottle,
} from "@nestjs/throttler";
import type { Request, Response, NextFunction } from "express";
import Redis from "ioredis";
import {
	Health,
	Login,
	Session,
	Workspace,
	WorkspacePage,
	ApiError,
} from "@ns/contracts";
import { database, settings, active, membership, matches } from "@ns/database";

const env = settings.parse(process.env);
const origin = new URL(process.env.APP_BASE_URL ?? "http://localhost:3000")
	.origin;
const secret = process.env.SESSION_SECRET ?? "";
if (secret.length < 32) throw Error("Missing SESSION_SECRET");
const db = database();
const redis = new Redis(env.REDIS_URL, {
	enableOfflineQueue: false,
	maxRetriesPerRequest: 1,
	commandTimeout: 1500,
});
redis.on("error", () => Logger.warn("Redis unavailable"));
const cookie = "nextsocial_session";
const options = {
	httpOnly: true,
	sameSite: "strict" as const,
	secure: origin.startsWith("https:"),
	path: "/api/v1",
};
const digest = (token: string) =>
	createHmac("sha256", secret).update(token).digest("hex");
function mutation(req: Request) {
	if (req.get("origin") !== origin || req.get("x-nextsocial") !== "1")
		throw new ForbiddenException();
}
async function current(req: Request) {
	const token = req.headers.cookie?.match(
		/(?:^|;\s*)nextsocial_session=([a-f0-9]{64})(?:;|$)/,
	)?.[1];
	if (!token) throw new UnauthorizedException();
	const session = await db.loginSession.findFirst({
		where: { sessionDigest: digest(token), ...active() },
		select: { id: true, userId: true },
	});
	if (!session) throw new UnauthorizedException();
	return session;
}
async function metadata(userId: string) {
	const rows = await db.membership.findMany({
		where: { userId },
		select: { workspaceId: true },
		orderBy: { workspaceId: "asc" },
	});
	return Session.parse({
		userId,
		workspaceIds: rows.map((r) => r.workspaceId),
	});
}
@Controller()
class HealthController {
	@SkipThrottle() @Get("health") live() {
		return Health.parse({ status: "ready", services: { api: true } });
	}
	@SkipThrottle() @Get("ready") async ready(
		@Res({ passthrough: true }) res: Response,
	) {
		const [postgres, queue] = await Promise.allSettled([
			db.workspace.count(),
			redis.ping(),
		]);
		const services = {
			postgres: postgres.status === "fulfilled",
			redis: queue.status === "fulfilled" && queue.value === "PONG",
		};
		const ok = services.postgres && services.redis;
		if (!ok) res.status(503);
		return Health.parse({ status: ok ? "ready" : "degraded", services });
	}
}
@Controller("session")
class Sessions {
	@Get() async read(@Req() req: Request) {
		return metadata((await current(req)).userId);
	}
	@Throttle({ default: { limit: 10, ttl: 60000 } })
	@Post()
	@HttpCode(200)
	async login(
		@Body() input: unknown,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		mutation(req);
		const parsed = Login.safeParse(input);
		if (!parsed.success) throw new UnprocessableEntityException();
		const { email, password } = parsed.data;
		const user = await db.user.findUnique({
			where: { email: email.toLowerCase() },
		});
		if (!(await matches(password, user?.passwordHash ?? null)) || !user)
			throw new UnauthorizedException();
		const token = randomBytes(32).toString("hex"),
			maxAge = 8 * 3600000;
		const result = await metadata(user.id);
		await db.loginSession.create({
			data: {
				userId: user.id,
				sessionDigest: digest(token),
				expiresAt: new Date(Date.now() + maxAge),
			},
		});
		res.cookie(cookie, token, { ...options, maxAge });
		return result;
	}
	@Delete() @HttpCode(204) async logout(
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		mutation(req);
		const { id } = await current(req);
		await db.loginSession.update({
			where: { id },
			data: { revokedAt: new Date() },
		});
		res.clearCookie(cookie, options);
	}
}
@Controller("workspaces")
class Workspaces {
	@Get() async list(@Req() req: Request, @Query("cursor") cursor?: string) {
		const { userId } = await current(req);
		if (
			cursor !== undefined &&
			(typeof cursor !== "string" || !cursor || cursor.length > 128)
		)
			throw new UnprocessableEntityException();
		const rows = await db.membership.findMany({
			where: { userId, workspaceId: { gt: cursor } },
			orderBy: { workspaceId: "asc" },
			take: 21,
			select: { role: true, workspace: { select: { id: true, name: true } } },
		});
		return WorkspacePage.parse({
			items: rows.slice(0, 20).map((r) => ({ ...r.workspace, role: r.role })),
			nextCursor: rows.length > 20 ? rows[19].workspace.id : null,
		});
	}
	@Get(":id") async one(@Req() req: Request, @Param("id") id: string) {
		const row = await membership(db, (await current(req)).id, id);
		if (!row) throw new ForbiddenException();
		return Workspace.parse({ ...row.workspace, role: row.role });
	}
}
@Module({
	imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 200 }])],
	providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
	controllers: [HealthController, Sessions, Workspaces],
})
class App {
	async onModuleDestroy() {
		redis.disconnect();
		await db.$disconnect();
	}
}
const codes: Record<number, string> = {
	400: "BAD_REQUEST",
	401: "UNAUTHORIZED",
	403: "FORBIDDEN",
	404: "NOT_FOUND",
	409: "CONFLICT",
	413: "TOO_LARGE",
	422: "INVALID_INPUT",
	429: "RATE_LIMIT",
	503: "UNAVAILABLE",
};
async function start() {
	const app = await NestFactory.create(App);
	app.enableShutdownHooks();
	app.setGlobalPrefix("api/v1");
	app.use((req: Request, res: Response, next: NextFunction) => {
		const requestId = randomUUID();
		res.set({ "X-Request-Id": requestId, "Cache-Control": "no-store" });
		res.on("finish", () =>
			Logger.log(
				JSON.stringify({
					requestId,
					method: req.method,
					status: res.statusCode,
				}),
			),
		);
		next();
	});
	app.enableCors({
		origin,
		credentials: true,
		allowedHeaders: ["Content-Type", "X-NextSocial"],
	});
	app.useGlobalFilters({
		catch(err: unknown, host) {
			const res = host.switchToHttp().getResponse<Response>();
			const status = err instanceof HttpException ? err.getStatus() : 500;
			const code = codes[status] ?? "INTERNAL";
			res
				.status(status)
				.json(
					ApiError.parse({
						code,
						message: code,
						requestId: String(res.getHeader("X-Request-Id") ?? randomUUID()),
						retryable: status >= 500 || status === 429,
					}),
				);
		},
	});
	await app.listen(Number(process.env.API_PORT ?? 4000), "0.0.0.0");
}
start().catch(() => {
	Logger.error("API startup failed");
	process.exit(1);
});
