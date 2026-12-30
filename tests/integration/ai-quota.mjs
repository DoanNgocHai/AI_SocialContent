import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { StudioCommand } from "@ns/contracts";
import { generate } from "../../apps/api/dist/modules/ai/local.js";
import {
	allowed,
	modelUsage,
	modelWindow,
	slots,
} from "../../apps/api/dist/modules/ai/quota.js";

const cmd = StudioCommand.parse(
	JSON.parse(
		readFileSync(
			new URL("../../specs/fixtures/studio-ai.json", import.meta.url),
		),
	),
);
const { REDIS_URL, DATABASE_URL } = process.env;
assert.equal(new URL(DATABASE_URL).pathname, "/ns_video_test");
assert.ok(["localhost", "127.0.0.1"].includes(new URL(REDIS_URL).hostname));
const Redis = createRequire(
	new URL("../../apps/api/package.json", import.meta.url),
)("ioredis");
const redis = new Redis(REDIS_URL);
try {
	for (const price of [undefined, 1, NaN, -1])
		assert.equal(allowed(true, price, 60), false);
	assert.equal(allowed(false, 0, 60), false);
	assert.equal(allowed(true, 0, NaN), false);
	assert.equal(allowed(true, 0, 1), true);
	const id = randomUUID();
	const model = "gemini:gemini-3.8-flash";
	const attempt = (name, m = model) =>
		slots(redis, `${id}-quota`, "test", name, id + name).reserve("q", 100, m);
	const batch = await Promise.all(
		Array.from({ length: 7 }, (_, i) => attempt(`m${i}`)),
	);
	assert.equal(batch.filter((v) => v === "GO").length, 5);
	assert.equal(batch.filter((v) => v === "WAITING_QUOTA").length, 2);
	assert.equal(
		await attempt("unknown", "gemini:gemini-pro-latest"),
		"WAITING_QUOTA",
	);
	const window = modelWindow(`${id}-quota`, model);
	assert.notEqual(
		modelWindow(id, model, Date.parse("2026-12-28T07:59:59Z")).day,
		modelWindow(id, model, Date.parse("2026-12-28T08:00:00Z")).day,
	);
	const [stats] = await modelUsage(redis, `${id}-quota`, [model]);
	assert.equal(stats.used, 5);
	assert.equal(stats.reserved, 60000);
	const other = "gemini:gemini-3.5-flash-lite";
	assert.equal(await attempt("other", other), "GO");
	await redis.set(modelWindow(`${id}-quota`, other).day, 500, "EX", 120);
	assert.equal(await attempt("exhausted", other), "WAITING_QUOTA");
	assert.equal(await redis.get(window.day), "5");
	console.log(
		"PASS Gemini atomic RPM, token reservations, day rollover, RPD and model isolation",
	);
	const pair = ["a", "b"].map((name) =>
		slots(redis, id, "user", name, id + name),
	);
	const decisions = await Promise.all(pair.map((s) => s.reserve("hash", 1)));
	assert.deepEqual([...decisions].sort(), ["GO", "WAITING_QUOTA"]);
	const won = pair[decisions.indexOf("GO")];
	assert.equal(await won.reserve("hash", 1), "BUSY");
	assert.equal(await won.finish("saved"), 1);
	assert.equal(await won.finish("changed"), 0);
	assert.equal(await won.reserve("hash", 1), "saved");
	assert.equal(await won.reserve("different", 1), "CONFLICT");
	assert.equal(
		await slots(redis, randomUUID(), "a", "b", id).reserve("hash", 0),
		"WAITING_QUOTA",
	);
	const { Providers } = await import(
		"../../apps/api/dist/modules/ai/providers.js"
	);
	const { seal } = await import("../../apps/api/dist/modules/facebook/meta.js");
	const { ModelProbe } = await import("@ns/contracts");
	const master = Buffer.from(randomUUID().replaceAll("-", ""));
	Object.assign(process.env, {
		STUDIO_API_ENABLED: "true",
		STUDIO_AI_LIMIT: "60",
		AI_COST_POLICY: "FREE_ONLY",
		STUDIO_VAULT_KEY: master.toString("hex"),
	});
	const probeRow = {
		workspaceId: id,
		provider: "openai",
		revision: 1,
		models: ["openai:gpt-5.4-mini", "openai:gpt-image-2"],
		checkedAt: new Date(),
		credential: seal(
			master,
			JSON.stringify(["studio-v1", id, "openai"]),
			"mock-only",
		),
	};
	const service = new Providers({
		redis,
		db: { studioProvider: { findUnique: async () => probeRow } },
	});
	service.admin = async () => ({ membershipId: id });
	const request = ModelProbe.parse({
		model: probeRow.models[0],
		revision: 1,
		consent: true,
		runId: randomUUID(),
		billing: "OPENAI_PAID_ONCE",
	});
	const probe = (overrides = {}) =>
		service.probe("", id, { ...request, ...overrides });
	const original = globalThis.fetch;
	try {
		let count = 0;
		globalThis.fetch = async (url, opts) => {
			count++;
			assert.equal(url, "https://api.openai.com/v1/chat/completions");
			assert.equal(JSON.parse(opts.body).max_completion_tokens, 128);
			return Response.json({ choices: [{ message: { content: "OK" } }] });
		};
		await assert.rejects(() => probe());
		process.env.STUDIO_OPENAI_MANUAL_PROBE = id + ":1";
		await assert.rejects(() => probe({ billing: "FREE_ONLY" }));
		await assert.rejects(() => probe({ revision: 2 }));
		await assert.rejects(() => probe({ model: probeRow.models[1] }));
		assert.equal(count, 0);
		assert.equal((await probe()).status, "OK");
		assert.equal((await probe()).status, "OK");
		assert.equal(count, 1);
		for (const [http, status] of [
			[401, "INVALID_KEY"],
			[403, "DENIED"],
			[404, "UNSUPPORTED"],
			[429, "LIMIT"],
			[503, "UNAVAILABLE"],
			[200, "EMPTY"],
		]) {
			globalThis.fetch = async () =>
				Response.json({ error: { message: "secret" } }, { status: http });
			const result = await probe({ runId: randomUUID() });
			assert.equal(result.status, status);
			assert.ok(!JSON.stringify(result).includes("secret"));
		}
		console.log(
			"PASS manual probe authorization, replay and sanitized responses",
		);
		let calls = 0;
		globalThis.fetch = async (url) => {
			assert.equal(url, "https://api.openai.com/v1/chat/completions");
			calls++;
			return calls === 1
				? new Response("{}", { status: 429 })
				: Response.json({
						choices: [{ message: { content: '{"scenes":[]}' } }],
					});
		};
		assert.equal(
			(
				await generate(
					{ ...cmd, model: "openai:gpt-test" },
					{ provider: "openai", model: "gpt-test", key: "mock" },
				)
			).result.reason,
			"WAITING_QUOTA",
		);
		assert.equal(
			(
				await generate(
					{ ...cmd, model: "openai:gpt-test" },
					{ provider: "openai", model: "gpt-test", key: "mock" },
				)
			).result.reason,
			"INVALID_OUTPUT",
		);
		assert.equal(calls, 2);
	} finally {
		globalThis.fetch = original;
	}
	console.log(
		"PASS FREE_ONLY T04/T09 contention, zero quota, replay, unknown price, 429, malformed script",
	);
} finally {
	redis.disconnect();
}
