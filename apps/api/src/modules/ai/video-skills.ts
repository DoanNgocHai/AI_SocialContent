import {
	ConflictException,
	ForbiddenException,
	Inject,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import {
	VideoSkill,
	type VideoSkillAction,
	VideoSkillLibrary,
} from "@ns/contracts";
import { membership } from "@ns/database";
import { Infrastructure } from "../../infrastructure/infrastructure.module.js";

@Injectable()
export class VideoSkillsService {
	constructor(@Inject(Infrastructure) private infra: Infrastructure) {}
	async library(
		session: string,
		workspaceId: string,
		command?: VideoSkillAction,
	) {
		return this.infra.db.$transaction(async (tx) => {
			const member = await membership(tx, session, workspaceId);
			if (
				!member ||
				!["OWNER", "ADMIN", "MANAGER", "CREATOR"].includes(member.role)
			)
				throw new ForbiddenException();
			const editable = ["OWNER", "ADMIN"].includes(member.role);
			if (command) {
				if (!editable) throw new ForbiddenException();
				await tx.$queryRaw`SELECT id FROM "Workspace" WHERE id=${workspaceId} FOR UPDATE`;
				if (command.action === "save") {
					const { action, ...value } = command;
					const latest = await tx.videoSkillRevision.findFirst({
						where: { workspaceId, skillId: value.skillId },
						orderBy: { revision: "desc" },
					});
					if (latest?.revision === value.revision) {
						const { skillId, revision, name, ideas, story, shot, production } =
							latest;
						const stored = VideoSkill.parse({
							skillId,
							revision,
							name,
							ideas,
							story,
							shot,
							production: production ?? undefined,
						});
						if (
							JSON.stringify(stored) !== JSON.stringify(VideoSkill.parse(value))
						)
							throw new ConflictException();
					} else {
						if (value.revision !== (latest?.revision ?? 0) + 1)
							throw new ConflictException();
						await tx.videoSkillRevision.create({
							data: { workspaceId, ...value, authorId: member.membershipId },
						});
					}
				} else {
					const { channelId, previous, target } = command;
					const where = { workspaceId_channelId: { workspaceId, channelId } };
					const channel = await tx.channel.findFirst({
						where: { workspaceId, id: channelId },
						select: { videoDefault: true },
					});
					if (!channel) throw new NotFoundException();
					const current = channel.videoDefault;
					const matches = (ref: typeof target) =>
						current?.skillId === ref?.skillId &&
						current?.revision === ref?.revision;
					if (!matches(target)) {
						if (!matches(previous)) throw new ConflictException();
						if (target) {
							if (
								!(await tx.videoSkillRevision.findFirst({
									where: { workspaceId, ...target },
								}))
							)
								throw new NotFoundException();
							await tx.videoSkillDefault.upsert({
								where,
								create: { workspaceId, channelId, ...target },
								update: target,
							});
						} else await tx.videoSkillDefault.delete({ where });
					}
				}
			}
			const channels = await tx.channel.findMany({
				where: {
					workspaceId,
					grants: editable
						? undefined
						: { some: { membershipId: member.membershipId, revokedAt: null } },
				},
				select: {
					id: true,
					name: true,
					platform: true,
					videoDefault: { select: { skillId: true, revision: true } },
				},
				orderBy: { name: "asc" },
			});
			const skills = await tx.videoSkillRevision.findMany({
				where: { workspaceId },
				select: {
					skillId: true,
					revision: true,
					name: true,
					ideas: true,
					story: true,
					shot: true,
					production: true,
				},
				orderBy: [{ createdAt: "desc" }, { revision: "desc" }],
			});
			return VideoSkillLibrary.parse({
				editable,
				skills: skills.map((s) => ({
					...s,
					production: s.production ?? undefined,
				})),
				channels,
			});
		});
	}
}
