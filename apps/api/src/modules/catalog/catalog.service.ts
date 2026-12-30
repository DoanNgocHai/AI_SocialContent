import {
	Inject,
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException,
	UnprocessableEntityException,
} from "@nestjs/common";
import { SimulateConsent } from "@ns/contracts";
import { consentConnection } from "./catalog.repository.js";
import { membership } from "@ns/database";
import { createHash } from "node:crypto";
import { Infrastructure } from "../../infrastructure/infrastructure.module.js";
import { type Action, type Resource, parse, schemas } from "./catalog.input.js";
import { listCatalog, writeCatalog } from "./catalog.repository.js";
function stablePayload(data: object) {
	// The validated DTOs are flat. Group membership is a set.
	return JSON.stringify(
		Object.fromEntries(
			Object.entries(data)
				.sort(([a], [b]) => a.localeCompare(b))
				.map(([key, value]) => [
					key,
					key === "channelIds" && Array.isArray(value)
						? value.slice().sort()
						: value,
				]),
		),
	);
}

function errorCode(error: unknown) {
	return typeof error === "object" && error !== null && "code" in error
		? error.code
		: undefined;
}

type Actor = { id: string; userId: string };

@Injectable()
export class CatalogService {
	constructor(
		@Inject(Infrastructure) private readonly infrastructure: Infrastructure,
	) {}

	async list(
		actor: Actor,
		workspaceId: string,
		kind: Resource,
		cursor?: string,
	) {
		const { db } = this.infrastructure;
		const member = await membership(db, actor.id, workspaceId);
		if (!member) throw new ForbiddenException();
		const unrestricted = member.role === "OWNER" || member.role === "ADMIN";
		if (!unrestricted && kind !== "channels") throw new ForbiddenException();
		return listCatalog(
			db,
			kind,
			workspaceId,
			cursor,
			unrestricted ? undefined : member.membershipId,
		);
	}
	async change(
		actor: Actor,
		key: string,
		workspaceId: string,
		kind: Resource,
		action: Action | "consent",
		id: string,
		body?: unknown,
	) {
		const data =
			action === "consent"
				? parse(SimulateConsent, body)
				: action === "delete"
					? {}
					: parse<object>(schemas[kind][action], body);
		const scope = JSON.stringify([actor.userId, kind, action, id]);
		const payloadHash = createHash("sha256")
			.update(stablePayload(data))
			.digest("hex");
		for (let attempt = 0; attempt < 3; attempt++) {
			try {
				return await this.infrastructure.db.$transaction(
					async (tx) => {
						const member = await membership(tx, actor.id, workspaceId);
						if (member?.role !== "OWNER" && member?.role !== "ADMIN")
							throw new ForbiddenException();
						const past = await tx.idempotencyRecord.findUnique({
							where: { workspaceId_scope_key: { workspaceId, scope, key } },
						});
						if (past) {
							if (past.payloadHash !== payloadHash)
								throw new ConflictException();
							return past.response;
						}
						const result =
							action === "consent"
								? await consentConnection(
										tx,
										workspaceId,
										id,
										parse(SimulateConsent, data).outcome,
									)
								: await writeCatalog(tx, kind, action, workspaceId, id, data);
						const resourceId =
							"id" in result && typeof result.id === "string" ? result.id : id;
						await tx.auditEvent.create({
							data: {
								workspaceId,
								actorId: actor.userId,
								action: `${kind}.${action}`,
								resourceId,
							},
						});
						await tx.idempotencyRecord.create({
							data: {
								workspaceId,
								scope,
								key,
								payloadHash,
								statusCode: action === "create" ? 201 : 200,
								response: result,
							},
						});
						return result;
					},
					{ isolationLevel: "Serializable" },
				);
			} catch (error) {
				const code = errorCode(error);
				if ((code === "P2034" || code === "P2002") && attempt < 2) continue;
				if (
					code === "P2034" ||
					code === "P2002" ||
					(code === "P2003" && action === "delete")
				)
					throw new ConflictException();
				if (code === "P2003") throw new UnprocessableEntityException();
				if (code === "P2025") throw new NotFoundException();
				throw error;
			}
		}
		throw new ConflictException();
	}
}
