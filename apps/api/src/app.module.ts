import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { InfrastructureModule } from "./infrastructure/infrastructure.module.js";
import { AiModule } from "./modules/ai/ai.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { CatalogModule } from "./modules/catalog/catalog.module.js";
import { FacebookModule } from "./modules/facebook/facebook.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { PlannerModule } from "./modules/planner/planner.module.js";
import { SocialModule } from "./modules/social/social.module.js";
import { VideoModule } from "./modules/video/video.module.js";
import { WorkspacesModule } from "./modules/workspaces/workspaces.module.js";

@Module({
	imports: [
		ThrottlerModule.forRoot([{ ttl: 60000, limit: 200 }]),
		InfrastructureModule,
		AuthModule,
		AiModule,
		FacebookModule,
		CatalogModule,
		PlannerModule,
		SocialModule,
		VideoModule,
		HealthModule,
		WorkspacesModule,
	],
	providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
