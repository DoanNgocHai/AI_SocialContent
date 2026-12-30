import { ConflictException, NotFoundException } from "@nestjs/common";
import { type AccessChange, OperationsView } from "@ns/contracts";
import type { Prisma } from "@ns/database";
import { profiles } from "../social/links.repository.js";
import { manageMember } from "./invitations.js";
import { oauthReadiness } from "./oauth-readiness.js";
export async function operations(
	tx: Prisma.TransactionClient,
	workspaceId: string,
	cursor?: string,
) {
	const members = await tx.membership.findMany({
		where: { workspaceId },
		select: {
			id: true,
			userId: true,
			user: { select: { email: true } },
			role: true,
			grants: { where: { revokedAt: null }, select: { channelId: true } },
		},
		orderBy: { createdAt: "asc" },
	});
	const users = new Map(members.map((m) => [m.userId, m.user.email]));
	if (
		cursor &&
		!(await tx.auditEvent.count({ where: { workspaceId, id: cursor } }))
	)
		throw new NotFoundException();
	const events = await tx.auditEvent.findMany({
		where: { workspaceId },
		orderBy: [{ createdAt: "desc" }, { id: "desc" }],
		take: 101,
		...(cursor
			? { cursor: { workspaceId_id: { workspaceId, id: cursor } }, skip: 1 }
			: {}),
		select: {
			id: true,
			actorId: true,
			createdAt: true,
			resourceId: true,
			action: true,
		},
	});
	const channels = await tx.channel.findMany({
		where: { workspaceId },
		select: {
			id: true,
			name: true,
			platform: true,
			externalId: true,
			status: true,
			connection: { select: { status: true, scopes: true } },
		},
		orderBy: { name: "asc" },
	});
	const links = await profiles(tx, workspaceId, channels);
	return OperationsView.parse({
		oauth: oauthReadiness(),
		members: members.map((m) => ({
			id: m.id,
			email: m.user.email,
			role: m.role,
			channelIds: m.grants.map((g) => g.channelId),
		})),
		nextCursor: events.length > 100 ? events[99].id : null,
		invitations: (
			await tx.invitation.findMany({
				where: { workspaceId, expiresAt: { gt: new Date() } },
				select: { id: true, email: true, role: true, expiresAt: true },
				orderBy: { expiresAt: "desc" },
			})
		).map((i) => ({ ...i, expiresAt: i.expiresAt.toISOString() })),
		events: events.slice(0, 100).map(({ actorId, createdAt, ...e }) => ({
			...e,
			actor: users.get(actorId) ?? null,
			at: createdAt.toISOString(),
		})),
		channels: channels.map(
			({ connection, externalId: _externalId, ...row }) => ({
				profile: links.get(row.id) ?? null,
				...row,
				connection: connection?.status ?? null,
				missing: ["channels:read", "videos:publish"].filter(
					(scope) => !connection?.scopes.includes(scope),
				),
			}),
		),
	});
}

export async function changeAccess(
	tx: Prisma.TransactionClient,
	workspaceId: string,
	actorId: string,
	cmd: AccessChange,
) {
	if (!("channelId" in cmd)) return manageMember(tx, workspaceId, actorId, cmd);
	const { membershipId, channelId, action } = cmd;
	const target = await tx.membership.findFirst({
		where: { workspaceId, id: membershipId },
		select: { role: true },
	});
	if (
		!target ||
		!(await tx.channel.count({ where: { workspaceId, id: channelId } }))
	)
		throw new NotFoundException();
	if (target.role === "OWNER" || target.role === "ADMIN")
		throw new ConflictException();
	const key = { workspaceId, membershipId, channelId };
	const where = { workspaceId_membershipId_channelId: key };
	const current = await tx.channelGrant.findUnique({ where });
	if ((current?.revokedAt === null) === (action === "grant"))
		return { affected: 0 };
	if (current)
		await tx.channelGrant.update({
			where,
			data: { revokedAt: action === "grant" ? null : new Date() },
		});
	else await tx.channelGrant.create({ data: key });
	await tx.auditEvent.create({
		data: {
			workspaceId,
			actorId,
			action: `access.${action}`,
			resourceId: `${membershipId}/${channelId}`,
		},
	});
	return { affected: 1 };
}
