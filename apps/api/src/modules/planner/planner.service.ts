import {
	ConflictException,
	ForbiddenException,
	Inject,
	Injectable,
	NotFoundException,
	UnprocessableEntityException,
} from "@nestjs/common";
import {
	type AccessChange,
	type CampaignCommand,
	type PlannerCommand,
	PlannerView,
} from "@ns/contracts";
import { checksum, membership, type Prisma } from "@ns/database";
import type { Request } from "express";
import { Infrastructure } from "../../infrastructure/infrastructure.module.js";
import { profiles } from "../social/links.repository.js";
import { listCampaigns, writeCampaign } from "./campaign.repository.js";
import { schedulePreparation } from "./delivery.repository.js";
import { motionKey, normalize } from "./motion.js";
import { changeAccess, operations } from "./operations.repository.js";
import { loadScenes, saveScenes } from "./story.repository.js";

async function access(
	tx: Prisma.TransactionClient,
	session: string,
	workspaceId: string,
) {
	const member = await membership(tx, session, workspaceId);
	if (!member) throw new ForbiddenException();
	const grants =
		member.role === "OWNER" || member.role === "ADMIN"
			? undefined
			: { some: { membershipId: member.membershipId, revokedAt: null } };
	return { member, where: { workspaceId, grants } };
}

@Injectable()
export class PlannerService {
	constructor(@Inject(Infrastructure) private infra: Infrastructure) {}
	async upload(
		session: string,
		workspaceId: string,
		itemId: string,
		version: number,
		slot: number,
		req: Request,
	) {
		if (slot < 0 || slot > 5) throw new NotFoundException();
		await this.infra.db.$transaction(async (tx) => {
			const { member, where } = await access(tx, session, workspaceId);
			if (!["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(member.role))
				throw new ForbiddenException();
			if (
				!(await tx.plannedItem.findFirst({
					where: {
						workspaceId,
						id: itemId,
						version,
						channel: where,
						studioDeletedAt: null,
					},
				}))
			)
				throw new NotFoundException();
		});
		const data = await normalize(req);
		await this.infra.redis.set(
			motionKey(session, workspaceId, itemId, version, slot),
			data,
			"EX",
			900,
		);
		return { motionHash: checksum(data) };
	}
	async story(
		session: string,
		workspaceId: string,
		itemId: string,
		version: number,
	) {
		return this.infra.db.$transaction(
			async (tx) => {
				const { where } = await access(tx, session, workspaceId);
				const rev = await tx.plannedRevision.findFirst({
					where: {
						workspaceId,
						itemId,
						version,
						item: { version, channel: where },
					},
					select: { sceneKeys: true },
				});
				if (!rev) throw new NotFoundException();
				return loadScenes(tx, { workspaceId, itemId }, rev.sceneKeys);
			},
			{ isolationLevel: "RepeatableRead" },
		);
	}
	read(session: string, workspaceId: string) {
		return this.infra.db.$transaction(
			async (tx) => {
				const { member, where } = await access(tx, session, workspaceId);
				const channels = await tx.channel.findMany({
					where,
					select: {
						id: true,
						name: true,
						status: true,
						platform: true,
						externalId: true,
						brand: { select: { id: true, name: true } },
						groups: { select: { group: { select: { id: true, name: true } } } },
						connection: { select: { name: true, status: true } },
					},
					orderBy: { name: "asc" },
				});
				const items = await tx.plannedItem.findMany({
					where: { workspaceId, channel: where },
					include: { revisions: { orderBy: { version: "desc" }, take: 1 } },
					orderBy: { id: "asc" },
				});
				const slots = await tx.plannedSlot.findMany({
					where: {
						workspaceId,
						channel: where,
						revision: { item: { channel: where } },
					},
					include: {
						revision: {
							include: {
								item: {
									select: {
										version: true,
										campaign: { select: { paused: true } },
									},
								},
							},
						},
					},
					orderBy: [{ at: "asc" }, { channelId: "asc" }],
				});
				const links = await profiles(
					tx,
					workspaceId,
					where.grants ? [] : channels,
				);
				return PlannerView.parse({
					campaigns: await listCampaigns(tx, where),
					role: member.role,
					channels: channels.map((c) => ({
						...c,
						profile: links.get(c.id) ?? null,
						brand: where.grants ? null : c.brand,
						groups: where.grants ? [] : c.groups.map((g) => g.group),
						connection: where.grants ? null : c.connection,
					})),
					items: items.map((item) => {
						const rev = item.revisions[0];
						return {
							itemId: item.id,
							channelId: item.channelId,
							version: item.version,
							title: rev.title,
							text: rev.text,
							approved: !!rev.approvedBy,
							studioDeletedAt: item.studioDeletedAt?.toISOString() ?? null,
							studioRevision: item.studioRevision,
							film: rev.sceneKeys.length > 0,
						};
					}),
					slots: slots.map((slot) => ({
						slotId: slot.slotId,
						film: slot.revision.sceneKeys.length > 0,
						campaignPaused: slot.revision.item.campaign?.paused ?? false,
						confirmedAt: slot.confirmedAt?.toISOString() ?? null,
						issue: slot.issue,
						preparationError: slot.preparationError,
						preparation: slot.preparedAt
							? "READY"
							: slot.preparationError
								? "FAILED"
								: slot.lease
									? "RENDERING"
									: slot.scheduledBy
										? "PENDING"
										: "MANUAL",
						itemId: slot.itemId,
						version: slot.version,
						channelId: slot.channelId,
						at: slot.at.toISOString(),
						title: slot.revision.title,
						text: slot.revision.text,
						status: slot.confirmedAt
							? "MANUAL_CONFIRMED"
							: slot.revision.item.version === slot.version
								? "SCHEDULED"
								: "NEEDS_REVIEW",
					})),
				});
			},
			{ isolationLevel: "RepeatableRead" },
		);
	}

	operations(session: string, workspaceId: string, cursor?: string) {
		return this.infra.db.$transaction(
			async (tx) => {
				const { member } = await access(tx, session, workspaceId);
				if (!["OWNER", "ADMIN"].includes(member.role))
					throw new ForbiddenException();
				return operations(tx, workspaceId, cursor);
			},
			{ isolationLevel: "RepeatableRead" },
		);
	}
	async change(
		actor: { id: string; userId: string },
		workspaceId: string,
		cmd:
			| PlannerCommand
			| { action: "access"; command: AccessChange }
			| { action: "batch"; command: CampaignCommand },
	) {
		try {
			return await this.infra.db.$transaction(
				async (tx) => {
					const { member, where } = await access(tx, actor.id, workspaceId);
					if (cmd.action === "access") {
						if (!["OWNER", "ADMIN"].includes(member.role))
							throw new ForbiddenException();
						return changeAccess(tx, workspaceId, actor.userId, cmd.command);
					}
					if (cmd.action === "batch") {
						const ids = await writeCampaign(tx, where, member, cmd.command);
						if (ids.length)
							await tx.auditEvent.createMany({
								data: ids.map((resourceId) => ({
									resourceId,
									workspaceId,
									actorId: actor.userId,
									action: `campaign.${cmd.command.action}`,
								})),
							});
						return { affected: ids.length };
					}
					const writes =
						cmd.action === "approve"
							? ["REVIEWER"]
							: cmd.action === "schedule"
								? []
								: ["CREATOR"];
					if (!["OWNER", "ADMIN", "MANAGER", ...writes].includes(member.role))
						throw new ForbiddenException();
					const key = { workspaceId, id: cmd.itemId };
					if (cmd.action === "create") {
						if (
							!(await tx.channel.count({
								where: { ...where, id: cmd.channelId },
							}))
						)
							throw new NotFoundException();
						await tx.plannedItem.create({
							data: { ...key, channelId: cmd.channelId },
						});
						await tx.plannedRevision.create({
							data: {
								workspaceId,
								itemId: cmd.itemId,
								version: 1,
								title: cmd.title,
								text: cmd.text,
							},
						});
					} else {
						const item = await tx.plannedItem.findFirst({
							where: { ...key, channel: where },
						});
						if (!item) throw new NotFoundException();
						if (cmd.action === "story" && item.studioDeletedAt)
							throw new ConflictException();
						if (item.version !== cmd.version) throw new ConflictException();
						const revisionKey = {
							workspaceId,
							itemId: cmd.itemId,
							version: cmd.version,
						};
						const revisionWhere = { workspaceId_itemId_version: revisionKey };
						if (
							cmd.action === "trashProject" ||
							cmd.action === "restoreProject"
						) {
							const trash = cmd.action === "trashProject";
							if (
								item.studioRevision !== cmd.studioRevision ||
								Boolean(item.studioDeletedAt) === trash
							)
								throw new ConflictException();
							const changed = await tx.plannedItem.updateMany({
								where: {
									...key,
									version: cmd.version,
									studioRevision: cmd.studioRevision,
								},
								data: {
									studioDeletedAt: trash ? new Date() : null,
									studioRevision: { increment: 1 },
								},
							});
							if (!changed.count) throw new ConflictException();
						} else if (cmd.action === "edit" || cmd.action === "story") {
							const prev = await tx.plannedRevision.findUniqueOrThrow({
								where: revisionWhere,
							});
							const sceneKeys =
								cmd.action === "story"
									? await saveScenes(
											tx,
											{ workspaceId, itemId: cmd.itemId },
											member.membershipId,
											cmd.scenes,
											prev.sceneKeys,
											(slot) =>
												this.infra.redis.getBuffer(
													motionKey(
														actor.id,
														workspaceId,
														cmd.itemId,
														cmd.version,
														slot,
													),
												),
										)
									: prev.sceneKeys;
							if (
								cmd.action === "story" &&
								(cmd.caption ?? prev.text) === prev.text &&
								sceneKeys.every(
									(digest, index) => prev.sceneKeys[index] === digest,
								)
							)
								return { itemId: cmd.itemId };
							await tx.plannedItem.update({
								where: { workspaceId_id: key },
								data: { version: { increment: 1 } },
							});
							await tx.plannedRevision.create({
								data: {
									...revisionKey,
									version: cmd.version + 1,
									sceneKeys,
									title: cmd.action === "story" ? prev.title : cmd.title,
									text:
										cmd.action === "story"
											? (cmd.caption ?? prev.text)
											: cmd.text,
								},
							});
						} else if (cmd.action === "approve") {
							await tx.plannedRevision.updateMany({
								where: { ...revisionKey, approvedBy: null },
								data: { approvedBy: member.membershipId },
							});
						} else {
							const rev = await tx.plannedRevision.findUniqueOrThrow({
								where: revisionWhere,
							});
							if (!rev.approvedBy) throw new ConflictException();
							const at = new Date(cmd.at);
							if (
								at.getTime() <= Date.now() ||
								at.getUTCSeconds() !== 0 ||
								at.getUTCMilliseconds() !== 0
							)
								throw new UnprocessableEntityException();
							const targets = await tx.channel.findMany({
								where: { ...where, id: { in: cmd.channelIds } },
								select: { status: true },
							});
							if (targets.length !== cmd.channelIds.length)
								throw new NotFoundException();
							if (targets.some((target) => target.status !== "ACTIVE"))
								throw new ConflictException();
							for (const channelId of [...cmd.channelIds].sort()) {
								const slot = { workspaceId, channelId, at };
								const existing = await tx.plannedSlot.findUnique({
									where: { workspaceId_channelId_at: slot },
								});
								if (
									existing &&
									(existing.confirmedAt ||
										existing.itemId !== cmd.itemId ||
										existing.version === cmd.version)
								)
									throw new ConflictException();
								if (existing)
									await tx.plannedSlot.update({
										where: { workspaceId_channelId_at: slot },
										data: {
											version: cmd.version,
											issue: null,
											...schedulePreparation(member.membershipId),
										},
									});
								else
									await tx.plannedSlot.create({
										data: {
											...slot,
											itemId: cmd.itemId,
											version: cmd.version,
											scheduledBy: member.membershipId,
										},
									});
							}
						}
					}
					await tx.auditEvent.create({
						data: {
							workspaceId,
							actorId: actor.userId,
							action: `planner.${cmd.action}`,
							resourceId: cmd.itemId,
						},
					});
					return { itemId: cmd.itemId };
				},
				{ isolationLevel: "Serializable" },
			);
		} catch (error) {
			if (
				typeof error === "object" &&
				error !== null &&
				"code" in error &&
				["P2034", "P2002", "P2003"].includes(String(error.code))
			)
				throw new ConflictException();
			throw error;
		}
	}
}
