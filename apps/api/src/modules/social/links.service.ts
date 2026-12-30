import { randomUUID } from "node:crypto";
import {
	ConflictException,
	ForbiddenException,
	Inject,
	Injectable,
	NotFoundException,
	ServiceUnavailableException,
} from "@nestjs/common";
import { type LinkAction, LinkResult } from "@ns/contracts";
import { membership, type Prisma } from "@ns/database";
import { Infrastructure } from "../../infrastructure/infrastructure.module.js";
import { open, seal } from "../facebook/meta.js";
import { account, profile } from "./links.repository.js";
import {
	type Credential,
	Reconnect,
	readProfile,
	renew,
	settings,
} from "./profile.js";

@Injectable()
export class LinksService {
	constructor(@Inject(Infrastructure) private infra: Infrastructure) {}
	async change(
		actor: { id: string; userId: string },
		workspaceId: string,
		input: LinkAction,
	) {
		const { db, redis } = this.infra;
		const { channelId, version: linkVersion, action } = input;
		const guard = async (tx: Prisma.TransactionClient) => {
			const role = (await membership(tx, actor.id, workspaceId))?.role;
			if (role !== "ADMIN" && role !== "OWNER") throw new ForbiddenException();
		};
		const { channel, row } = await db.$transaction(async (tx) => {
			await guard(tx);
			const channel = await tx.channel.findUnique({
				where: { workspaceId_id: { workspaceId, id: channelId } },
			});
			if (!channel) throw new NotFoundException();
			const row = await account(
				tx,
				workspaceId,
				channel.platform,
				channel.externalId,
			);
			if (!row || row.linkVersion !== linkVersion)
				throw new ConflictException();
			return { channel, row };
		});
		const { platform: p, externalId } = channel;
		const fb = { workspaceId, pageId: externalId, linkVersion };
		const social = { workspaceId, provider: p, externalId, linkVersion };
		const lock = `oauth:manage:${linkVersion}`;
		const owner = randomUUID();
		if (!(await redis.set(lock, owner, "EX", 45, "NX")))
			throw new ConflictException();
		try {
			const audit = async (tx: Prisma.TransactionClient, event: string) =>
				tx.auditEvent.create({
					data: {
						workspaceId,
						actorId: actor.userId,
						resourceId: channelId,
						action: `${p}.${event}`,
					},
				});
			if (action === "disconnect")
				return await db.$transaction(async (tx) => {
					await guard(tx);
					const removed =
						p === "facebook"
							? await tx.facebookPage.deleteMany({ where: fb })
							: await tx.socialAccount.deleteMany({ where: social });
					if (removed.count !== 1) throw new ConflictException();
					await audit(tx, "disconnect");
					return { profile: null };
				});
			await guard(db);
			const current = await account(db, workspaceId, p, externalId);
			if (
				!current ||
				current.linkVersion !== linkVersion ||
				current.credential !== row.credential
			)
				throw new ConflictException();
			const c = settings(p);
			if (!c) throw new ServiceUnavailableException();
			const signal = AbortSignal.timeout(17000);
			let changes: {
				name?: string;
				avatarUrl?: string | null;
				syncIssue: string | null;
			};
			try {
				let access: string;
				if (p === "facebook")
					access = open(
						c.key,
						JSON.stringify([workspaceId, externalId]),
						row.credential,
					);
				else {
					if (!("expiresAt" in row)) throw Error();
					const context = JSON.stringify([workspaceId, p, externalId]);
					const previous: Credential = JSON.parse(
						open(c.key, context, row.credential),
					);
					access = previous.access;
					if (row.expiresAt.getTime() <= Date.now() + 300000) {
						const renewed = await renew(p, externalId, previous, signal);
						const credential = seal(
							c.key,
							context,
							JSON.stringify(renewed.credential),
						);
						await db.$transaction(async (tx) => {
							await guard(tx);
							const updated = await tx.socialAccount.updateMany({
								where: { ...social, credential: row.credential },
								data: { credential, expiresAt: renewed.expiresAt },
							});
							if (!updated.count) throw new ConflictException();
							await audit(tx, "refresh");
						});
						access = renewed.credential.access;
					}
				}
				changes = {
					...(await readProfile(p, externalId, access, c.secret, signal)),
					syncIssue: null,
				};
			} catch (err) {
				if (
					err instanceof ForbiddenException ||
					err instanceof ConflictException
				)
					throw err;
				changes = {
					syncIssue: err instanceof Reconnect ? "RECONNECT" : "ERROR",
				};
			}
			return await db.$transaction(async (tx) => {
				await guard(tx);
				const data = {
					...changes,
					checkedAt: new Date(),
					linkVersion: randomUUID(),
				};
				const updated =
					p === "facebook"
						? await tx.facebookPage.updateMany({ where: fb, data })
						: await tx.socialAccount.updateMany({ where: social, data });
				if (!updated.count) throw new ConflictException();
				await audit(tx, changes.syncIssue ? "sync_failed" : "sync");
				const saved = await account(tx, workspaceId, p, externalId);
				if (!saved) throw new ConflictException();
				return LinkResult.parse({ profile: profile(p, saved) });
			});
		} finally {
			await redis.eval(
				"if redis.call('get',KEYS[1]) == ARGV[1] then return redis.call('del',KEYS[1]) end return 0",
				1,
				lock,
				owner,
			);
		}
	}
}
