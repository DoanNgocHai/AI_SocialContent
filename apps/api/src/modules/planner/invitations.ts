import { createHash, randomBytes } from "node:crypto";
import {
	ConflictException,
	ForbiddenException,
	UnprocessableEntityException,
} from "@nestjs/common";
import {
	type AcceptInvitation,
	type AccessChange,
	TeamRole,
} from "@ns/contracts";
import {
	type database,
	matches,
	type Prisma,
	passwordHash,
} from "@ns/database";

const digest = (code: string) =>
	createHash("sha256").update(code).digest("hex");
export async function manageMember(
	tx: Prisma.TransactionClient,
	workspaceId: string,
	actorId: string,
	cmd: Exclude<AccessChange, { action: "grant" | "revoke" }>,
) {
	let resourceId: string;
	let code: string | undefined;
	if (cmd.action === "invite") {
		const email = cmd.email.toLowerCase();
		if (await tx.membership.count({ where: { workspaceId, user: { email } } }))
			throw new ConflictException();
		const key = { workspaceId, email };
		const where = { workspaceId_email: key };
		const old = await tx.invitation.findUnique({ where });
		if (old && old.expiresAt > new Date()) throw new ConflictException();
		code = randomBytes(32).toString("hex");
		const values = {
			role: cmd.role,
			digest: digest(code),
			expiresAt: new Date(Date.now() + 86400000),
		};
		if (old) await tx.invitation.delete({ where });
		resourceId = (await tx.invitation.create({ data: { ...key, ...values } }))
			.id;
	} else if (cmd.action === "cancel") {
		if (
			!(await tx.invitation.deleteMany({ where: { workspaceId, id: cmd.id } }))
				.count
		)
			return { affected: 0 };
		resourceId = cmd.id;
	} else {
		const where = { workspaceId_id: { workspaceId, id: cmd.membershipId } };
		const member = await tx.membership.findUnique({ where });
		if (!member || !TeamRole.safeParse(member.role).success)
			throw new ForbiddenException();
		if (member.role === cmd.role) return { affected: 0 };
		if (member.role !== cmd.previous) throw new ConflictException();
		await tx.membership.update({ where, data: { role: cmd.role } });
		resourceId = member.id;
	}
	await tx.auditEvent.create({
		data: {
			actorId,
			workspaceId,
			resourceId,
			action:
				cmd.action === "role"
					? `member.role.${cmd.previous}.${cmd.role}`
					: `member.${cmd.action}`,
		},
	});
	return { affected: 1, code };
}

export async function accept(
	db: ReturnType<typeof database>,
	input: AcceptInvitation,
) {
	const email = input.email.toLowerCase();
	const key = {
		email,
		digest: digest(input.code),
		expiresAt: { gt: new Date() },
	};
	const invite = await db.invitation.findFirst({ where: key });
	if (!invite) throw new ForbiddenException();
	const existing = await db.user.findUnique({ where: { email } });
	if (existing && !(await matches(input.password, existing.passwordHash)))
		throw new ForbiddenException();
	if (!existing && input.password.length < 12)
		throw new UnprocessableEntityException();
	const hash = existing ? null : await passwordHash(input.password);
	return db.$transaction(async (tx) => {
		const { workspaceId } = invite;
		const consumed = await tx.invitation.deleteMany({
			where: { ...key, id: invite.id, expiresAt: { gt: new Date() } },
		});
		if (!consumed.count) throw new ForbiddenException();
		if (
			existing &&
			!(await tx.user.count({
				where: { id: existing.id, email, passwordHash: existing.passwordHash },
			}))
		)
			throw new ForbiddenException();
		const user =
			existing ??
			(await tx.user.create({ data: { email, passwordHash: hash } }));
		const result = await tx.membership.create({
			data: { workspaceId, userId: user.id, role: TeamRole.parse(invite.role) },
		});
		await tx.auditEvent.create({
			data: {
				workspaceId,
				actorId: user.id,
				action: "member.accept",
				resourceId: result.id,
			},
		});
		return { affected: 1 };
	});
}
