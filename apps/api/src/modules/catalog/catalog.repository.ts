import {
	ConflictException,
	UnprocessableEntityException,
} from "@nestjs/common";
import {
	BrandCreate,
	BrandPage,
	BrandUpdate,
	Channel,
	ChannelCreate,
	ChannelPage,
	ChannelUpdate,
	ConnectionCreate,
	ConnectionPage,
	ConnectionUpdate,
	type ConsentOutcome,
	GroupCreate,
	GroupPage,
	GroupUpdate,
	Platform,
} from "@ns/contracts";
import type { database, Prisma } from "@ns/database";
import { connectors } from "../connections/simulated-connectors.js";
import { account } from "../social/links.repository.js";
import { type Action, parse, type Resource } from "./catalog.input.js";

type Db = ReturnType<typeof database>;
type SelectedChannel = Prisma.ChannelGetPayload<{
	include: {
		groups: { select: { groupId: true } };
		connection: { select: { status: true; scopes: true } };
	};
}>;

const channelRelations = {
	groups: { select: { groupId: true }, orderBy: { groupId: "asc" } },
	connection: { select: { status: true, scopes: true } },
} satisfies Prisma.ChannelInclude;

function channelDto(row: SelectedChannel, includeLinks = true) {
	const connected =
		row.status === "ACTIVE" && row.connection?.status === "CONNECTED";
	return Channel.parse({
		id: row.id,
		name: row.name,
		platform: row.platform,
		externalId: row.externalId,
		status: row.status,
		brandId: includeLinks ? row.brandId : null,
		connectionId: includeLinks ? row.connectionId : null,
		groupIds: includeLinks ? row.groups.map(({ groupId }) => groupId) : [],
		capabilities: {
			canSync: Boolean(
				connected && row.connection?.scopes.includes("channels:read"),
			),
			canPublishVideo: Boolean(
				connected && row.connection?.scopes.includes("videos:publish"),
			),
		},
	});
}

export async function consentConnection(
	tx: Prisma.TransactionClient,
	workspaceId: string,
	id: string,
	outcome: ConsentOutcome,
) {
	const where = { workspaceId_id: { workspaceId, id } };
	const { provider } = await tx.connection.findUniqueOrThrow({
		where,
		select: { provider: true },
	});
	return connectionDto(
		await tx.connection.update({
			where,
			data: connectors[Platform.parse(provider)].consent(outcome),
		}),
	);
}

function connectionDto(row: {
	id: string;
	name: string;
	provider: string;
	status: string;
	scopes: string[];
}) {
	const { id, name, provider, status, scopes } = row;
	return { id, name, provider, status, scopes, mode: "simulation" as const };
}

function page<T extends { id: string }>(rows: T[]) {
	return {
		items: rows.slice(0, 20),
		nextCursor: rows.length > 20 ? rows[19].id : null,
	};
}

export async function listCatalog(
	db: Db,
	kind: Resource,
	workspaceId: string,
	cursor: string | undefined,
	membershipId?: string,
) {
	const where = { workspaceId, id: { gt: cursor } };
	const ordering = { orderBy: { id: "asc" as const }, take: 21 };
	switch (kind) {
		case "brands":
			return BrandPage.parse(
				page(
					await db.brand.findMany({
						where,
						...ordering,
						select: { id: true, name: true },
					}),
				),
			);
		case "groups": {
			const groups = await db.channelGroup.findMany({
				where,
				...ordering,
				include: { members: { orderBy: { channelId: "asc" } } },
			});
			return GroupPage.parse(
				page(
					groups.map(({ id, name, members }) => ({
						id,
						name,
						channelIds: members.map((row) => row.channelId),
					})),
				),
			);
		}
		case "connections":
			return ConnectionPage.parse(
				page(
					(await db.connection.findMany({ where, ...ordering })).map(
						connectionDto,
					),
				),
			);
		case "channels": {
			const grants = membershipId
				? { some: { membershipId, revokedAt: null } }
				: undefined;
			const channels = await db.channel.findMany({
				where: { ...where, grants },
				...ordering,
				include: channelRelations,
			});
			return ChannelPage.parse(
				page(channels.map((row) => channelDto(row, !membershipId))),
			);
		}
	}
}

async function validateGroupMembers(
	tx: Prisma.TransactionClient,
	workspaceId: string,
	ids: string[],
) {
	if (
		(await tx.channel.count({ where: { workspaceId, id: { in: ids } } })) !==
		ids.length
	) {
		throw new UnprocessableEntityException();
	}
}

export async function writeCatalog(
	tx: Prisma.TransactionClient,
	kind: Resource,
	action: Action,
	workspaceId: string,
	id: string,
	body: unknown,
) {
	const where = { workspaceId_id: { workspaceId, id } };
	switch (kind) {
		case "brands":
			if (action === "delete") {
				await tx.brand.delete({ where });
				return { deleted: true };
			}
			return action === "create"
				? tx.brand.create({
						data: { workspaceId, ...parse(BrandCreate, body) },
						select: { id: true, name: true },
					})
				: tx.brand.update({
						where,
						data: parse(BrandUpdate, body),
						select: { id: true, name: true },
					});
		case "connections":
			if (action === "delete") {
				await tx.connection.delete({ where });
				return { deleted: true };
			}
			return connectionDto(
				action === "create"
					? await tx.connection.create({
							data: { workspaceId, ...parse(ConnectionCreate, body) },
						})
					: await tx.connection.update({
							where,
							data: parse(ConnectionUpdate, body),
						}),
			);
		case "groups": {
			if (action === "delete") {
				await tx.channelGroup.delete({ where });
				return { deleted: true };
			}
			const input =
				action === "create"
					? parse(GroupCreate, body)
					: parse(GroupUpdate, body);
			const { name, channelIds } = input;
			if (channelIds) await validateGroupMembers(tx, workspaceId, channelIds);
			const group =
				action === "create"
					? await tx.channelGroup.create({
							data: { workspaceId, name: parse(GroupCreate, body).name },
						})
					: await tx.channelGroup.update({ where, data: { name } });
			if (channelIds) {
				await tx.channelGroupMember.deleteMany({
					where: { workspaceId, groupId: group.id },
				});
				await tx.channelGroupMember.createMany({
					data: channelIds.map((channelId) => ({
						workspaceId,
						groupId: group.id,
						channelId,
					})),
				});
			}
			const members = await tx.channelGroupMember.findMany({
				where: { workspaceId, groupId: group.id },
				orderBy: { channelId: "asc" },
				select: { channelId: true },
			});
			return {
				id: group.id,
				name: group.name,
				channelIds: members.map(({ channelId }) => channelId),
			};
		}
		case "channels": {
			if (action === "delete") {
				const prior = await tx.channel.findUnique({ where });
				if (
					prior &&
					(await account(tx, workspaceId, prior.platform, prior.externalId))
				)
					throw new ConflictException();
				await tx.channel.delete({ where });
				return { deleted: true };
			}
			// PostgreSQL enforces tenant and provider alignment on both optional links.
			const row =
				action === "create"
					? await tx.channel.create({
							data: { workspaceId, ...parse(ChannelCreate, body) },
							include: channelRelations,
						})
					: await tx.channel.update({
							where,
							data: parse(ChannelUpdate, body),
							include: channelRelations,
						});
			return channelDto(row);
		}
	}
}
