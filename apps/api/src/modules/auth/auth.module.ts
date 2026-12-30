import {
	Inject,
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	Module,
	Post,
	Req,
	Res,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { InfrastructureModule } from "../../infrastructure/infrastructure.module.js";
import { AuthService, SESSION_COOKIE } from "./auth.service.js";

@Controller("session")
class SessionController {
	constructor(@Inject(AuthService) private readonly auth: AuthService) {}

	@Get()
	async read(@Req() req: Request) {
		return this.auth.metadata((await this.auth.current(req)).userId);
	}

	@Throttle({ default: { limit: 10, ttl: 60000 } })
	@Post()
	@HttpCode(200)
	async login(
		@Body() input: unknown,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	) {
		this.auth.assertMutation(req);
		const { result, token, maxAge } = await this.auth.login(input);
		res.cookie(SESSION_COOKIE, token, { ...this.auth.cookieOptions, maxAge });
		return result;
	}

	@Delete()
	@HttpCode(204)
	async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
		this.auth.assertMutation(req);
		const { id } = await this.auth.current(req);
		await this.auth.revoke(id);
		res.clearCookie(SESSION_COOKIE, this.auth.cookieOptions);
	}
}

@Module({
	imports: [InfrastructureModule],
	controllers: [SessionController],
	providers: [AuthService],
	exports: [AuthService],
})
export class AuthModule {}
