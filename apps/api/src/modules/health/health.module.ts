import { Inject, Controller, Get, Module, Res } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { Health } from "@ns/contracts";
import type { Response } from "express";
import {
	Infrastructure,
	InfrastructureModule,
} from "../../infrastructure/infrastructure.module.js";
@Controller()
class HealthController {
	constructor(
		@Inject(Infrastructure) private readonly infrastructure: Infrastructure,
	) {}
	@SkipThrottle() @Get("health") live() {
		return Health.parse({ status: "ready", services: { api: true } });
	}
	@SkipThrottle() @Get("ready") async ready(
		@Res({ passthrough: true }) res: Response,
	) {
		const [postgres, queue] = await Promise.allSettled([
			this.infrastructure.db.workspace.count(),
			this.infrastructure.redis.ping(),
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

@Module({ imports: [InfrastructureModule], controllers: [HealthController] })
export class HealthModule {}
