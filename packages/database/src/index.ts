import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { type Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";

export const settings = z.object({
	DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
	REDIS_URL: z.url({ protocol: /^redis$/ }),
	EXTERNAL_MODE: z.literal("simulation").default("simulation"),
	AI_COST_POLICY: z.literal("FREE_ONLY").default("FREE_ONLY"),
	PUBLISH_LIVE_ENABLED: z.literal("false").default("false"),
	WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(8).default(1),
});
export function database() {
	const env = settings.parse(process.env);
	return new PrismaClient({
		adapter: new PrismaPg({
			connectionString: env.DATABASE_URL,
			connectionTimeoutMillis: 2000,
			query_timeout: 3000,
		}),
	});
}

export const active = () => ({
	revokedAt: null,
	expiresAt: { gt: new Date() },
});
export async function membership(
	db: Prisma.TransactionClient,
	sessionId: string,
	workspaceId: string,
) {
	const member = await db.membership.findFirst({
		where: {
			workspaceId,
			user: { sessions: { some: { id: sessionId, ...active() } } },
		},
		select: {
			id: true,
			role: true,
			workspace: { select: { id: true, name: true } },
		},
	});
	return member
		? {
				membershipId: member.id,
				role: member.role,
				workspace: member.workspace,
			}
		: null;
}
export type { Prisma } from "@prisma/client";
export { checksum, sceneDigest } from "./scene.js";
export { approvedVideo } from "./video.js";

function derive(password: string, salt: string) {
	return new Promise<Buffer>((resolve, reject) =>
		scrypt(
			password,
			salt,
			64,
			{ N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 },
			(err, key) => (err ? reject(err) : resolve(key)),
		),
	);
}
export async function passwordHash(password: string) {
	const salt = randomBytes(16).toString("hex");
	return ["scrypt1", salt, (await derive(password, salt)).toString("hex")].join(
		"$",
	);
}
export async function matches(password: string, stored: string | null) {
	const [version, salt, hash] = (stored ?? "").split("$");
	const key = await derive(password, salt || "dummy");
	return (
		version === "scrypt1" &&
		hash?.length === 128 &&
		timingSafeEqual(key, Buffer.from(hash, "hex"))
	);
}
