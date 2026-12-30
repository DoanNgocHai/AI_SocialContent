import {
	ConflictException,
	ForbiddenException,
	NotFoundException,
	UnprocessableEntityException,
} from "@nestjs/common";
import type { CampaignCommand } from "@ns/contracts";
import type { Prisma } from "@ns/database";

export function schedulePreparation(scheduledBy: string) {
	return {
		scheduledBy,
		lease: null,
		nextAttemptAt: null,
		attempts: 0,
		preparedAt: null,
		preparationError: null,
	};
}
export async function updateDelivery(
	tx: Prisma.TransactionClient,
	scope: Prisma.ChannelWhereInput & { workspaceId: string },
	member: { membershipId: string; role: string },
	cmd: Extract<CampaignCommand, { slotId: string }>,
) {
	if (!["OWNER", "ADMIN", "MANAGER"].includes(member.role))
		throw new ForbiddenException();
	const slot = await tx.plannedSlot.findFirst({
		where: {
			slotId: cmd.slotId,
			workspaceId: scope.workspaceId,
			channel: scope,
			revision: { item: { channel: scope } },
		},
		include: {
			channel: { select: { status: true } },
			revision: {
				include: {
					item: {
						select: { version: true, campaign: { select: { paused: true } } },
					},
				},
			},
		},
	});
	if (!slot) throw new NotFoundException();
	if (slot.confirmedAt) {
		if (
			cmd.action === "confirm" &&
			cmd.version === slot.version &&
			slot.at.getTime() === Date.parse(cmd.at)
		)
			return [];
		throw new ConflictException();
	}
	if (
		slot.at.getTime() !== Date.parse(cmd.at) ||
		slot.version !== cmd.version ||
		slot.channel.status !== "ACTIVE" ||
		slot.revision.item.version !== slot.version ||
		!slot.revision.approvedBy
	)
		throw new ConflictException();
	const where = { slotId: slot.slotId };
	if (cmd.action === "prepare") {
		if (slot.revision.item.campaign?.paused) throw new ConflictException();
		if (slot.preparedAt || (slot.scheduledBy && !slot.preparationError))
			return [];
		await tx.plannedSlot.update({
			where,
			data: schedulePreparation(member.membershipId),
		});
	} else if (cmd.action === "move") {
		const at = new Date(cmd.nextAt);
		if (
			at.getTime() <= Date.now() ||
			at.getTime() % 60000 !== 0 ||
			at.getTime() === slot.at.getTime()
		)
			throw new UnprocessableEntityException();
		await tx.plannedSlot.update({
			where,
			data: {
				at,
				originalAt: slot.originalAt ?? slot.at,
				issue: null,
				...schedulePreparation(member.membershipId),
			},
		});
	} else if (cmd.action === "report") {
		await tx.plannedSlot.update({ where, data: { issue: cmd.issue } });
	} else {
		await tx.plannedSlot.update({
			where,
			data: {
				confirmedAt: new Date(),
				lease: null,
				confirmedBy: member.membershipId,
				issue: null,
			},
		});
	}
	return [slot.slotId];
}
