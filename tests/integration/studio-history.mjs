import { editorialFixture } from "./editorial-fixture.mjs";
import assert from "node:assert/strict";
import { randomUUID, createHmac } from "node:crypto";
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
const original = globalThis.fetch;
const sessionSecret = randomUUID();
const originalEnv = process.env;
process.env = { ...originalEnv, STUDIO_AI_LIMIT: "20" };
try {
	await db.$transaction(
		async (tx) => {
			const { id: workspaceId } = await tx.workspace.create({
				data: { name: "History test" },
			});
			const { id: userId } = await tx.user.create({
				data: { email: randomUUID() + "@example.test" },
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
			const instruction = "private-" + randomUUID();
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
			const cloud = { provider: "openai", model: "offline", key: randomUUID() };
			const gateway = new Gateway(
				{ sessionSecret, settings: { REDIS_URL } },
				{ db: tx, redis },
				{ resolve: async () => cloud },
			);
			gateway.settings = async () => ({ enabled: true, cloud: [cmd.model] });
			const run = (input = cmd, ws = workspaceId) =>
				gateway.run(session, ws, input);
			const content = JSON.stringify(
				editorialFixture(
					JSON.parse(readFileSync("tests/fixtures/sky-example.json", "utf8")),
				),
			);
			let calls = 0;
			let payload;
			globalThis.fetch = async (_, options) => {
				calls++;
				payload = JSON.parse(options.body);
				if (calls === 2) return new Response(null, { status: 429 });
				if (calls === 3) throw Error("transport offline");
				return Response.json({
					choices: [{ message: { content } }],
					usage: { total_tokens: 456 },
				});
			};
			try {
				await assert.rejects(run(cmd, randomUUID()), { status: 403 });
				await assert.rejects(run({ ...cmd, instruction: "changed" }), {
					status: 409,
				});
				await assert.rejects(
					run({ ...cmd, skillRef: { ...skillRef, revision: 2 } }),
					{ status: 409 },
				);
				assert.equal(calls, 0);
				const reply = await run();
				assert.equal(reply.output.task, "creative");
				const filter = { workspaceId, actorId };
				const row = await tx.studioRun.findFirstOrThrow({ where: filter });
				assert.equal(row.state, "SUCCEEDED");
				assert.equal(row.tokens, 456n);
				assert.equal(row.skillId, skillRef.skillId);
				assert.equal(row.skillRevision, 1);
				assert.equal(row.route.domain, "science");
				assert.equal(row.route.workflow, "studio-topic@1");
				assert.equal(row.route.angle, "VISUAL");
				assert.equal(row.route.frames, 18);
				assert.equal(row.route.payoff, 18);
				assert.equal(row.route.whatIf, false);
				assert.ok(row.finishedAt && row.ms >= 0);
				assert.equal(
					row.requestDigest,
					createHmac("sha256", sessionSecret)
						.update(
							JSON.stringify([
								"studio-request-v1",
								workspaceId,
								cmd.model,
								payload,
							]),
						)
						.digest("hex"),
				);
				for (const text of [
					cloud.key,
					instruction,
					sessionSecret,
					"ánh sáng",
					JSON.parse(content).observe[0].narration,
				])
					assert.ok(!JSON.stringify({ ...row, tokens: null }).includes(text));
				assert.deepEqual(await run(), reply);
				await assert.rejects(run({ ...cmd, count: 7 }), { status: 409 });
				await redis.del(
					"studio:" + JSON.stringify([workspaceId, actorId, cmd.runId]),
				);
				await assert.rejects(run(), { status: 409 });
				assert.equal(calls, 1);
				for (const reason of ["WAITING_QUOTA", "UNAVAILABLE"]) {
					const attempt = { ...cmd, runId: randomUUID() };
					assert.equal((await run(attempt)).output.reason, reason);
					assert.equal(
						(
							await tx.studioRun.findFirstOrThrow({
								where: { ...filter, runId: attempt.runId },
							})
						).state,
						reason,
					);
				}
				assert.equal(await tx.studioRun.count({ where: filter }), 3);
				assert.equal(calls, 3);
				await tx.plannedItem.delete({
					where: { workspaceId_id: { workspaceId, id: itemId } },
				});
				assert.equal(await tx.studioRun.count({ where: filter }), 0);
			} finally {
				await gateway.onModuleDestroy();
			}
			throw rollback;
		},
		{ timeout: 20000 },
	);
} catch (e) {
	if (e !== rollback) throw e;
} finally {
	globalThis.fetch = original;
	process.env = originalEnv;
	redis.disconnect();
	await db.$disconnect();
}
console.log(
	"PASS Studio history, verified skill revision, isolation, digest, duplicate, cache expiry, 429, network error and cascade",
);
