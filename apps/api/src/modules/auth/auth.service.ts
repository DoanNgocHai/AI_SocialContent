import { createHmac, randomBytes } from "node:crypto";
import {
	Inject,
	ForbiddenException,
	Injectable,
	UnauthorizedException,
	UnprocessableEntityException,
} from "@nestjs/common";
import { Login, Session } from "@ns/contracts";
import { active, matches } from "@ns/database";
import type { Request } from "express";
import {
	ApiConfig,
	Infrastructure,
} from "../../infrastructure/infrastructure.module.js";

export const SESSION_COOKIE = "nextsocial_session";

@Injectable()
export class AuthService {
	constructor(
		@Inject(Infrastructure) private readonly infrastructure: Infrastructure,
		@Inject(ApiConfig) private readonly config: ApiConfig,
	) {}
	get cookieOptions() {
		return {
			httpOnly: true,
			sameSite: "strict" as const,
			secure: this.config.origin.startsWith("https:"),
			path: "/api/v1",
		};
	}
	private digest(token: string) {
		return createHmac("sha256", this.config.sessionSecret)
			.update(token)
			.digest("hex");
	}
	assertMutation(req: Request) {
		if (
			req.get("origin") !== this.config.origin ||
			req.get("x-nextsocial") !== "1"
		)
			throw new ForbiddenException();
	}
	async current(req: Request) {
		const token = req.headers.cookie?.match(
			/(?:^|;\s*)nextsocial_session=([a-f0-9]{64})(?:;|$)/,
		)?.[1];
		if (!token) throw new UnauthorizedException();
		const session = await this.infrastructure.db.loginSession.findFirst({
			where: { sessionDigest: this.digest(token), ...active() },
			select: { id: true, userId: true },
		});
		if (!session) throw new UnauthorizedException();
		return session;
	}
	async metadata(userId: string) {
		const rows = await this.infrastructure.db.membership.findMany({
			where: { userId },
			select: { workspaceId: true },
			orderBy: { workspaceId: "asc" },
		});
		return Session.parse({
			userId,
			workspaceIds: rows.map((r) => r.workspaceId),
		});
	}

	async login(input: unknown) {
		const parsed = Login.safeParse(input);
		if (!parsed.success) throw new UnprocessableEntityException();
		const { email, password } = parsed.data;
		const { db } = this.infrastructure;
		const user = await db.user.findUnique({
			where: { email: email.toLowerCase() },
		});
		if (!(await matches(password, user?.passwordHash ?? null)) || !user)
			throw new UnauthorizedException();
		const token = randomBytes(32).toString("hex");
		const maxAge = 8 * 3600000;
		const result = await this.metadata(user.id);
		await db.loginSession.create({
			data: {
				userId: user.id,
				sessionDigest: this.digest(token),
				expiresAt: new Date(Date.now() + maxAge),
			},
		});
		return { result, token, maxAge };
	}

	async revoke(id: string) {
		await this.infrastructure.db.loginSession.update({
			where: { id },
			data: { revokedAt: new Date() },
		});
	}
}
