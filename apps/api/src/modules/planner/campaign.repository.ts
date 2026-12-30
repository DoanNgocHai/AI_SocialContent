import { randomUUID } from "node:crypto";
import {
	ConflictException,
	ForbiddenException,
	NotFoundException,
	UnprocessableEntityException,
} from "@nestjs/common";
import type { CampaignCommand } from "@ns/contracts";
import type { Prisma } from "@ns/database";
import { schedulePreparation, updateDelivery } from "./delivery.repository.js";

type Scope = {
	workspaceId: string;
	grants?: Prisma.ChannelGrantListRelationFilter;
};
export async function listCampaigns(
	tx: Prisma.TransactionClient,
	where: Scope,
) {
	const rows = await tx.campaign.findMany({
		where: {
			workspaceId: where.workspaceId,
			targets: { every: { channel: where } },
		},
		include: {
			targets: true,
			items: { select: { id: true }, orderBy: { position: "asc" } },
		},
		orderBy: { start: "desc" },
	});
	return rows.map((row) => ({
		id: row.id,
		name: row.name,
		paused: row.paused,
		start: row.start.toISOString(),
		channelIds: row.targets.map((t) => t.channelId),
		itemIds: row.items.map((item) => item.id),
	}));
}

export async function writeCampaign(
	tx: Prisma.TransactionClient,
	where: Scope,
	member: { membershipId: string; role: string },
	cmd: CampaignCommand,
) {
	const { workspaceId } = where;
	const admin = ["OWNER", "ADMIN"].includes(member.role);
	if ("slotId" in cmd) return updateDelivery(tx, where, member, cmd);
	if (cmd.action === "channels") {
		if (!admin) throw new ForbiddenException();
		const result = await tx.channel.updateMany({
			where: { workspaceId, id: { in: cmd.channelIds } },
			data: { status: cmd.status },
		});
		if (result.count !== cmd.channelIds.length) throw new NotFoundException();
		return cmd.channelIds;
	}
	if (
		cmd.action === "pause" ||
		cmd.action === "resume" ||
		cmd.action === "retry"
	) {
		if (!admin && member.role !== "MANAGER") throw new ForbiddenException();
		const key = { workspaceId, id: cmd.id };
		const current = await tx.campaign.findFirst({
			where: {
				...key,
				targets: { every: { channel: where } },
				items: { every: { channel: where } },
			},
			select: { paused: true, targets: { select: { channelId: true } } },
		});
		if (!current) throw new NotFoundException();
		const scope = { workspaceId, revision: { item: { campaignId: cmd.id } } };
		if (cmd.action !== "retry") {
			const paused = cmd.action === "pause";
			if (current.paused === paused) return [];
			await tx.campaign.update({
				where: { workspaceId_id: key },
				data: { paused },
			});
			if (paused)
				await tx.plannedSlot.updateMany({
					where: {
						...scope,
						lease: { not: null },
						confirmedAt: null,
						preparedAt: null,
					},
					data: { lease: null, nextAttemptAt: null, attempts: 0 },
				});
			return [cmd.id];
		}
		if (current.paused) throw new ConflictException();
		const failed = await tx.plannedSlot.findMany({
			where: {
				workspaceId,
				slotId: { in: cmd.slotIds },
				channelId: { in: current.targets.map((t) => t.channelId) },
				channel: { ...where, status: "ACTIVE" },
				confirmedAt: null,
				preparedAt: null,
				preparationError: { in: ["CHECK_ACCESS", "RENDER_FAILED"] },
				revision: {
					approvedBy: { not: null },
					item: { campaignId: cmd.id, channel: where },
				},
			},
			select: {
				slotId: true,
				version: true,
				revision: { select: { item: { select: { version: true } } } },
			},
		});
		const ids = failed
			.filter((s) => s.version === s.revision.item.version)
			.map((s) => s.slotId);
		if (ids.length)
			await tx.plannedSlot.updateMany({
				where: { workspaceId, slotId: { in: ids } },
				data: schedulePreparation(member.membershipId),
			});
		return ids;
	}
	const extra =
		cmd.action === "approve"
			? "REVIEWER"
			: cmd.action === "plan"
				? "MANAGER"
				: "CREATOR";
	if (!admin && member.role !== "MANAGER" && member.role !== extra)
		throw new ForbiddenException();
	const campaignId = cmd.id;
	if (cmd.action === "create") {
		const start = new Date(cmd.start);
		if (start.getTime() <= Date.now() || start.getTime() % 60000 !== 0)
			throw new UnprocessableEntityException();
		const targets = await tx.channel.findMany({
			where: { ...where, id: { in: cmd.channelIds } },
			select: { status: true },
		});
		if (targets.length !== cmd.channelIds.length) throw new NotFoundException();
		if (targets.some((c) => c.status !== "ACTIVE"))
			throw new ConflictException();
		await tx.campaign.create({
			data: { workspaceId, id: campaignId, name: cmd.name, start },
		});
		await tx.campaignTarget.createMany({
			data: cmd.channelIds.map((channelId) => ({
				workspaceId,
				campaignId,
				channelId,
			})),
		});
		const items = cmd.posts.map((_, position) => ({
			id: randomUUID(),
			position,
			workspaceId,
			campaignId,
			channelId: cmd.channelIds[0],
		}));
		await tx.plannedItem.createMany({ data: items });
		await tx.plannedRevision.createMany({
			data: items.map((item) => ({
				workspaceId,
				itemId: item.id,
				version: 1,
				...cmd.posts[item.position],
			})),
		});
		return [campaignId];
	}
	const campaign = await tx.campaign.findFirst({
		where: {
			workspaceId,
			id: campaignId,
			targets: { every: { channel: where } },
		},
		include: {
			targets: { include: { channel: true } },
			items: {
				orderBy: { position: "asc" },
				include: { revisions: { orderBy: { version: "desc" }, take: 1 } },
			},
		},
	});
	if (!campaign) throw new NotFoundException();
	const { items, targets, start } = campaign;
	if (
		items.length !== cmd.posts.length ||
		items.some(
			(row, i) =>
				row.id !== cmd.posts[i].itemId || row.version !== cmd.posts[i].version,
		)
	)
		throw new ConflictException();
	if (cmd.action === "save") {
		for (const [i, post] of cmd.posts.entries()) {
			const prev = items[i].revisions[0];
			if (prev.title === post.title && prev.text === post.text) continue;
			await tx.plannedItem.update({
				where: { workspaceId_id: { workspaceId, id: post.itemId } },
				data: { version: { increment: 1 } },
			});
			await tx.plannedRevision.create({
				data: {
					...post,
					workspaceId,
					version: post.version + 1,
					sceneKeys: prev.sceneKeys,
				},
			});
		}
	} else if (cmd.action === "approve") {
		await tx.plannedRevision.updateMany({
			where: { workspaceId, approvedBy: null, OR: cmd.posts },
			data: { approvedBy: member.membershipId },
		});
	} else {
		if (
			items.some((i) => !i.revisions[0].approvedBy) ||
			targets.some((t) => t.channel.status !== "ACTIVE")
		)
			throw new ConflictException();
		const slots = cmd.posts.flatMap((post, i) =>
			targets.map((t) => ({
				...post,
				workspaceId,
				channelId: t.channelId,
				at: new Date(start.getTime() + i * 86400000),
			})),
		);
		const existing = await tx.plannedSlot.findMany({
			where: {
				workspaceId,
				channelId: { in: targets.map((t) => t.channelId) },
				OR: [
					{ at: { in: slots.map((s) => s.at) } },
					{ originalAt: { in: slots.map((s) => s.at) } },
				],
			},
		});
		const occupied = new Map(
			existing.map((s) => [`${s.channelId}/${s.at.getTime()}`, s]),
		);
		const moved = new Map(
			existing
				.filter((s) => s.originalAt)
				.map((s) => [
					`${s.itemId}/${s.channelId}/${s.originalAt?.getTime()}`,
					s,
				]),
		);
		const pending = [];
		for (const slot of slots) {
			const old =
				moved.get(`${slot.itemId}/${slot.channelId}/${slot.at.getTime()}`) ??
				occupied.get(`${slot.channelId}/${slot.at.getTime()}`);
			if (old?.confirmedAt && old.itemId === slot.itemId) continue;
			if (old?.itemId === slot.itemId && old.version === slot.version) continue;
			if (
				(old?.at ?? slot.at).getTime() <= Date.now() ||
				(old && old.itemId !== slot.itemId)
			)
				throw new ConflictException();
			if (old)
				await tx.plannedSlot.update({
					where: {
						workspaceId_channelId_at: {
							workspaceId,
							at: old.at,
							channelId: slot.channelId,
						},
					},
					data: {
						version: slot.version,
						issue: null,
						...schedulePreparation(member.membershipId),
					},
				});
			else pending.push({ ...slot, scheduledBy: member.membershipId });
		}
		if (pending.length) await tx.plannedSlot.createMany({ data: pending });
	}
	return [campaignId];
}
