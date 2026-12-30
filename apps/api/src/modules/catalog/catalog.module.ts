import {
	Inject,
	Body,
	Controller,
	Delete,
	Get,
	Headers,
	HttpCode,
	Module,
	Param,
	Patch,
	Post,
	Query,
	Req,
} from "@nestjs/common";
import { CatalogId, CatalogMutationKey } from "@ns/contracts";
import type { Request } from "express";
import { InfrastructureModule } from "../../infrastructure/infrastructure.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { AuthService } from "../auth/auth.service.js";
import { type Action, parse, resource, schemas } from "./catalog.input.js";
import { CatalogService } from "./catalog.service.js";

const collections = Object.keys(schemas);
const items = collections.map((collection) => `${collection}/:id`);

function requestResource(req: Request) {
	return resource(req.path.split("/")[5]);
}

@Controller("workspaces/:workspaceId")
class CatalogController {
	constructor(
		@Inject(AuthService) private readonly auth: AuthService,
		@Inject(CatalogService) private readonly catalog: CatalogService,
	) {}

	@Get(collections)
	async list(
		@Req() req: Request,
		@Param("workspaceId") workspaceId: string,
		@Query("cursor") cursor?: string,
	) {
		return this.catalog.list(
			await this.auth.current(req),
			parse(CatalogId, workspaceId),
			requestResource(req),
			cursor === undefined ? undefined : parse(CatalogId, cursor),
		);
	}

	@Post("connections/:id/simulate-consent")
	@HttpCode(200)
	consent(
		@Req() req: Request,
		@Param("workspaceId") workspaceId: string,
		@Param("id") id: string,
		@Headers("idempotency-key") key: unknown,
		@Body() body: unknown,
	) {
		return this.mutate(
			req,
			workspaceId,
			key,
			"consent",
			parse(CatalogId, id),
			body,
		);
	}

	@Post(collections)
	create(
		@Req() req: Request,
		@Param("workspaceId") workspaceId: string,
		@Headers("idempotency-key") key: unknown,
		@Body() body: unknown,
	) {
		return this.mutate(req, workspaceId, key, "create", "", body);
	}

	@Patch(items)
	update(
		@Req() req: Request,
		@Param("workspaceId") workspaceId: string,
		@Param("id") id: string,
		@Headers("idempotency-key") key: unknown,
		@Body() body: unknown,
	) {
		return this.mutate(
			req,
			workspaceId,
			key,
			"update",
			parse(CatalogId, id),
			body,
		);
	}

	@Delete(items)
	@HttpCode(200)
	remove(
		@Req() req: Request,
		@Param("workspaceId") workspaceId: string,
		@Param("id") id: string,
		@Headers("idempotency-key") key: unknown,
	) {
		return this.mutate(req, workspaceId, key, "delete", parse(CatalogId, id));
	}

	private async mutate(
		req: Request,
		workspaceId: string,
		key: unknown,
		action: Action | "consent",
		id: string,
		body?: unknown,
	) {
		this.auth.assertMutation(req);
		return this.catalog.change(
			await this.auth.current(req),
			parse(CatalogMutationKey, key),
			parse(CatalogId, workspaceId),
			requestResource(req),
			action,
			id,
			body,
		);
	}
}

@Module({
	imports: [InfrastructureModule, AuthModule],
	controllers: [CatalogController],
	providers: [CatalogService],
})
export class CatalogModule {}
