import "reflect-metadata";
import { Logger } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { ApiErrorFilter, requestContext } from "./http/http-boundary.js";
import { ApiConfig } from "./infrastructure/infrastructure.module.js";

async function start() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule);
	app.useBodyParser("json", { limit: "5mb" });
	const config = app.get(ApiConfig);
	app.enableShutdownHooks();
	app.setGlobalPrefix("api/v1");
	app.use(requestContext);
	app.enableCors({
		origin: config.origin,
		credentials: true,
		allowedHeaders: ["Content-Type", "X-NextSocial", "Idempotency-Key"],
	});
	app.useGlobalFilters(new ApiErrorFilter());
	await app.listen(config.port, "0.0.0.0");
}
start().catch(() => {
	Logger.error("API startup failed");
	process.exit(1);
});
