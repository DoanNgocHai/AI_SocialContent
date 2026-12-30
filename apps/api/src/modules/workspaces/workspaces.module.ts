import {
	Inject,
	Controller,
	ForbiddenException,
	Get,
	Module,
	Param,
	Query,
	Req,
	UnprocessableEntityException,
} from "@nestjs/common";
import { Workspace, WorkspacePage } from "@ns/contracts";
import { membership } from "@ns/database";
import type { Request } from "express";
import {
	Infrastructure,
	InfrastructureModule,
} from "../../infrastructure/infrastructure.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { AuthService } from "../auth/auth.service.js";
@Controller("workspaces")
class WorkspaceController {
	constructor(
		@Inject(AuthService) private readonly auth: AuthService,
		@Inject(Infrastructure) private readonly infrastructure: Infrastructure,
	) {}
	@Get() async list(@Req() req: Request, @Query("cursor") cursor?: string) {
		const { userId } = await this.auth.current(req);
		if (
			cursor !== undefined &&
			(typeof cursor !== "string" || !cursor || cursor.length > 128)
		)
			throw new UnprocessableEntityException();
		const rows = await this.infrastructure.db.membership.findMany({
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
		const row = await membership(
			this.infrastructure.db,
			(await this.auth.current(req)).id,
			id,
		);
		if (!row) throw new ForbiddenException();
		return Workspace.parse({ ...row.workspace, role: row.role });
	}
}

@Module({
	imports: [InfrastructureModule, AuthModule],
	controllers: [WorkspaceController],
})
export class WorkspacesModule {}
