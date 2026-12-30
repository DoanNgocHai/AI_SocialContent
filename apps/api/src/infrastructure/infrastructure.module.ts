import {
	Injectable,
	Logger,
	Module,
	type OnModuleDestroy,
} from "@nestjs/common";
import { database, settings } from "@ns/database";
import Redis from "ioredis";

@Injectable()
export class ApiConfig {
	readonly settings = settings.parse(process.env);
	readonly origin = new URL(process.env.APP_BASE_URL ?? "http://localhost:3000")
		.origin;
	readonly port = Number(process.env.API_PORT ?? 4000);
	readonly sessionSecret = process.env.SESSION_SECRET ?? "";

	constructor() {
		if (this.sessionSecret.length < 32)
			throw new Error("Missing SESSION_SECRET");
	}
}

@Injectable()
export class Infrastructure implements OnModuleDestroy {
	readonly db = database();
	readonly redis: Redis;

	constructor(config: ApiConfig) {
		this.redis = new Redis(config.settings.REDIS_URL, {
			enableOfflineQueue: false,
			maxRetriesPerRequest: 1,
			commandTimeout: 1500,
		});
		this.redis.on("error", () => Logger.warn("Redis unavailable"));
	}

	async onModuleDestroy() {
		this.redis.disconnect();
		await this.db.$disconnect();
	}
}

@Module({
	providers: [ApiConfig, Infrastructure],
	exports: [ApiConfig, Infrastructure],
})
export class InfrastructureModule {}
