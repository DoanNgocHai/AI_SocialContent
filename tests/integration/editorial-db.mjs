import { skySources, paired } from "./editorial-evidence.mjs";
import {
	editorialHostKey,
	editorialJobKey,
	EditorialStart,
} from "@ns/contracts";
import { tick } from "../../scripts/editorial-worker.mjs";
import { editorialFixture, reviewedScenes } from "./editorial-fixture.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { database } from "@ns/database";
import { StudioCommand, emptyRules } from "@ns/contracts";
import { Gateway } from "../../apps/api/dist/modules/ai/ai.module.js";
const { DATABASE_URL, REDIS_URL } = process.env;
assert.equal(new URL(DATABASE_URL).pathname, "/ns_video_test");
for (const url of [DATABASE_URL, REDIS_URL])
	assert.ok(["127.0.0.1", "localhost"].includes(new URL(url).hostname));
assert.equal(new URL(REDIS_URL).port, "56357");
const Redis = createRequire(
	new URL("../../apps/api/package.json", import.meta.url),
)("ioredis");
const redis = new Redis(REDIS_URL);
const db = database();
const rollback = new Error("rollback fixture");
const sessionSecret = randomUUID();
try {
	await db.$transaction(
		async (tx) => {
			const { id: workspaceId } = await tx.workspace.create({
				data: { name: "History test" },
			});
			const { id: userId } = await tx.user.create({
				data: { email: `${randomUUID()}@example.test` },
			});
			const { id: actorId } = await tx.membership.create({
				data: { workspaceId, userId, role: "OWNER" },
			});
			const { id: session } = await tx.loginSession.create({
				data: {
					userId,
					sessionDigest: randomUUID(),
					expiresAt: new Date(Date.now() + 60000),
				},
			});
			const { id: channelId } = await tx.channel.create({
				data: {
					workspaceId,
					name: "Test",
					platform: "youtube",
					externalId: randomUUID(),
				},
			});
			const itemId = randomUUID();
			await tx.plannedItem.create({
				data: { workspaceId, channelId, id: itemId },
			});
			const skillRef = { skillId: randomUUID(), revision: 1 };
			const instruction = `private-${randomUUID()}`;
			const packId = "knowledge@1";
			await tx.videoSkillRevision.create({
				data: {
					workspaceId,
					...skillRef,
					authorId: actorId,
					name: "Test",
					production: { ...emptyRules, packId },
					ideas: "idea",
					story: instruction,
					shot: "shot",
				},
			});
			const cmd = StudioCommand.parse({
				task: "creative",
				mode: "topic",
				version: 1,
				itemId,
				model: "openai:offline",
				text: JSON.stringify({
					topic: "Vì sao ánh sáng bị tán xạ?",
					pace: 4,
					direction: "shot",
					style: "",
				}),
				runId: randomUUID(),
				consent: true,
				count: 6,
				packId,
				skillRef,
				instruction,
			});
			const gateway = new Gateway(
				{ sessionSecret, settings: { REDIS_URL } },
				{ db: tx, redis },
				{},
			);

			const keys = [];
			try {
				const hostKey = editorialHostKey(workspaceId);
				keys.push(hostKey);
				const key = editorialJobKey(workspaceId, actorId, cmd.runId);
				keys.push(
					key,
					`${key}:pause`,
					`${editorialJobKey(workspaceId, actorId, itemId)}:revision:1:0`,
				);
				const start = EditorialStart.parse({
					research: "multi@1",
					runId: cmd.runId,
					revision: 0,
					consent: true,
					packId,
					instruction,
					skillRef,
					brief: JSON.parse(cmd.text),
				});
				const run = (v = start) =>
					gateway.editorial(session, workspaceId, itemId, 1, v.runId, v);
				const status = () => gateway.editorial(session, workspaceId, itemId, 1);
				assert.equal((await status()).online, false);
				await assert.rejects(run(), { status: 409 });
				await redis.set(hostKey, "1", "EX", 60);
				await assert.rejects(
					gateway.editorial(session, "other", itemId, 1, cmd.runId, start),
					{ status: 403 },
				);
				await assert.rejects(run({ ...start, instruction: "changed" }), {
					status: 409,
				});
				await assert.rejects(run({ ...start, revision: 1 }), { status: 409 });
				assert.equal((await run()).state, "QUEUED");
				assert.equal((await run()).runId, cmd.runId);
				await assert.rejects(run({ ...start, runId: randomUUID() }), {
					status: 409,
				});
				assert.equal((await status()).runId, cmd.runId);
				let calls = 0;
				const quote = "Bầu trời có màu xanh vì ánh sáng bị tán xạ.";
				const worker = {
					db: tx,
					redis,
					secret: sessionSecret,
					workspaceId,
					quota: async () => true,
					search: async () => skySources(quote),
					ask: async (provider, p) => {
						calls++;
						if (provider === "codex")
							return editorialFixture(
								JSON.parse(
									readFileSync("tests/fixtures/sky-example.json", "utf8"),
								),
							);
						assert.equal(provider, "agy");
						return {
							digest: p.digest,
							flow: reviewedScenes(p),
							facts: "SUPPORTED",
							issues: [],
							scores: [9, 6, 7],
							answer: "Ánh sáng bị tán xạ.",
							comparison: "AGREE",
							evidence: paired(p, quote),
						};
					},
				};
				await tick({ ...worker, quota: async () => false });
				assert.equal((await status()).reason, "LIMIT");
				await run();
				await tick({ ...worker, quota: async () => "CODEX_CREDITS" });
				assert.equal((await status()).reason, "CODEX_CREDITS");
				assert.equal(calls, 0);
				assert.equal((await status()).state, "PAUSED");
				await run();
				await tick(worker);
				await tick(worker);
				assert.equal(calls, 1);
				await tick({
					...worker,
					quota: async (provider) => {
						assert.equal(provider, "agy");
						return "AGY_WEEK";
					},
				});
				const held = await status();
				assert.equal(held.state, "PAUSED");
				assert.equal(held.reason, "AGY_WEEK");
				assert.equal(held.runId, cmd.runId);
				assert.equal(calls, 1);
				await run();
				await gateway.editorial(
					session,
					workspaceId,
					itemId,
					1,
					cmd.runId,
					undefined,
					true,
				);
				assert.equal((await status()).state, "PAUSED");
				await run();
				await tick(worker);
				const result = await status();
				assert.equal(result.state, "SUCCEEDED");
				assert.equal(result.output.mode, "topic");
				assert.equal(result.sources[0].title, "Bầu trời");
				assert.equal((await run()).state, "SUCCEEDED");
				assert.equal(await tick(worker), false);
				assert.equal(calls, 2);
				const row = await tx.studioRun.findFirstOrThrow({
					where: { workspaceId },
				});
				assert.ok(!JSON.stringify(row).includes(instruction));
				await tx.membership.updateMany({
					where: { workspaceId },
					data: { role: "CREATOR" },
				});
				await assert.rejects(run(), { status: 404 });
				await tx.channelGrant.create({
					data: { workspaceId, membershipId: actorId, channelId },
				});
				await assert.rejects(run(), { status: 403 });
				await tx.membership.updateMany({
					where: { workspaceId },
					data: { role: "OWNER" },
				});
				await tx.boardRevision.create({
					data: {
						workspaceId,
						itemId,
						author: actorId,
						revision: 1,
						content: {},
					},
				});
				await assert.rejects(
					gateway.editorial(session, workspaceId, itemId, 1, cmd.runId),
					{ status: 409 },
				);
				const next = { ...start, revision: 1, runId: randomUUID() };
				keys.push(
					editorialJobKey(workspaceId, actorId, next.runId),
					`${editorialJobKey(workspaceId, actorId, itemId)}:revision:1:1`,
				);
				await run(next);
				await tx.plannedItem.updateMany({
					where: { workspaceId },
					data: { studioDeletedAt: new Date() },
				});
				await tick(worker);
				assert.equal(
					(
						await tx.studioRun.findFirstOrThrow({
							where: { workspaceId, runId: next.runId },
						})
					).state,
					"FAILED",
				);
				assert.equal(calls, 2);
			} finally {
				await redis.del(...keys);
				await gateway.onModuleDestroy();
			}
			throw rollback;
		},
		{ timeout: 20000 },
	);
} catch (e) {
	if (e !== rollback) throw e;
} finally {
	redis.disconnect();
	await db.$disconnect();
}
console.log(
	"PASS editorial API, scope, idempotency, pause, replay, roles, version, trash and reset",
);
