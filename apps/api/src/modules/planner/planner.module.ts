import {
	Body,
	Controller,
	Get,
	Header,
	HttpCode,
	Inject,
	Module,
	Param,
	ParseIntPipe,
	ParseUUIDPipe,
	Post,
	Query,
	Req,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import {
	AcceptInvitation,
	AccessChange,
	CampaignCommand,
	CatalogId,
	PlannerCommand,
} from "@ns/contracts";
import type { Request } from "express";
import {
	Infrastructure,
	InfrastructureModule,
} from "../../infrastructure/infrastructure.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { AuthService } from "../auth/auth.service.js";
import { parse } from "../catalog/catalog.input.js";
import { accept } from "./invitations.js";
import { PlannerService } from "./planner.service.js";

@Controller("invitations")
class InvitationsController {
	constructor(
		@Inject(AuthService) private auth: AuthService,
		@Inject(Infrastructure) private infra: Infrastructure,
	) {}
	@Post("accept")
	@Throttle({ default: { limit: 10, ttl: 60000 } })
	@HttpCode(200)
	async join(@Req() req: Request, @Body() body: unknown) {
		this.auth.assertMutation(req);
		return accept(this.infra.db, parse(AcceptInvitation, body));
	}
}
@Controller("workspaces/:workspaceId/planner")
class PlannerController {
	constructor(
		@Inject(AuthService) private auth: AuthService,
		@Inject(PlannerService) private planner: PlannerService,
	) {}
	@Header("Cache-Control", "private, no-store")
	@Post("story/:itemId/:version/motion/:slot")
	@Throttle({ default: { limit: 18, ttl: 60000 } })
	@HttpCode(200)
	async upload(
		@Req() req: Request,
		@Param("workspaceId") workspace: string,
		@Param("itemId", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
		@Param("slot", ParseIntPipe) slot: number,
	) {
		this.auth.assertMutation(req);
		return this.planner.upload(
			(await this.auth.current(req)).id,
			workspace,
			item,
			version,
			slot,
			req,
		);
	}
	@Header("Cache-Control", "private, no-store")
	@Get("story/:itemId/:version")
	async story(
		@Req() req: Request,
		@Param("workspaceId") workspace: string,
		@Param("itemId", ParseUUIDPipe) item: string,
		@Param("version", ParseIntPipe) version: number,
	) {
		return this.planner.story(
			(await this.auth.current(req)).id,
			workspace,
			item,
			version,
		);
	}
	@Get("operations") async operations(
		@Query("cursor") cursor: unknown,
		@Req() req: Request,
		@Param("workspaceId") workspace: string,
	) {
		return this.planner.operations(
			(await this.auth.current(req)).id,
			workspace,
			cursor === undefined ? undefined : parse(CatalogId, cursor),
		);
	}
	@Header("Cache-Control", "no-store")
	@Post("operations")
	@HttpCode(200)
	async access(
		@Req() req: Request,
		@Param("workspaceId") workspace: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		return this.planner.change(await this.auth.current(req), workspace, {
			action: "access",
			command: parse(AccessChange, body),
		});
	}
	@Get() async read(
		@Req() req: Request,
		@Param("workspaceId") workspace: string,
	) {
		return this.planner.read((await this.auth.current(req)).id, workspace);
	}
	@Post("batch") @HttpCode(200) async batch(
		@Req() req: Request,
		@Param("workspaceId") workspace: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		return this.planner.change(await this.auth.current(req), workspace, {
			action: "batch",
			command: parse(CampaignCommand, body),
		});
	}
	@Post() @HttpCode(200) async change(
		@Req() req: Request,
		@Param("workspaceId") workspace: string,
		@Body() body: unknown,
	) {
		this.auth.assertMutation(req);
		const actor = await this.auth.current(req);
		return this.planner.change(actor, workspace, parse(PlannerCommand, body));
	}
}
@Module({
	imports: [AuthModule, InfrastructureModule],
	controllers: [PlannerController, InvitationsController],
	providers: [PlannerService],
})
export class PlannerModule {}
