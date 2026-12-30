import { editorialFixture } from "./editorial-fixture.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import {
	apiDefaults,
	knowledgeStory,
	studioInitial,
	studioModel,
} from "@ns/contracts";
import { generate } from "../../apps/api/dist/modules/ai/local.js";
import {
	listModels,
	Providers,
} from "../../apps/api/dist/modules/ai/providers.js";
import { seal } from "../../apps/api/dist/modules/facebook/meta.js";

const preferred = "gemini:gemini-3.5-flash-lite";
const story = "gemini:gemini-3.8-flash",
	shot = "gemini:gemini-3.6-flash",
	imageId = "openai:gpt-image-1";
const catalog = {
	enabled: true,
	cloud: [imageId, preferred, story, shot],
	defaults: { ...studioInitial, script: preferred },
};
const quota = {
	model: story,
	rpm: 5,
	tpm: 250000,
	rpd: 20,
	recent: 0,
	used: 0,
	reserved: 0,
	paused: false,
};
for (const task of ["ideas", "caption"])
	assert.equal(studioModel(catalog, task), preferred);
for (const task of ["script", "story"])
	assert.equal(studioModel(catalog, task), story);
for (const task of ["shot", "visual", "motion"])
	assert.equal(studioModel(catalog, task), shot);
assert.equal(studioModel(catalog, "image"), imageId);
assert.equal(studioModel(catalog, "voice"), undefined);
assert.equal(studioModel({ ...catalog, enabled: false }, "story"), undefined);
assert.equal(
	studioModel({ ...catalog, disabled: [story, shot] }, "story"),
	preferred,
);
assert.equal(
	studioModel({ ...catalog, disabled: [imageId] }, "image"),
	undefined,
);
assert.equal(
	studioModel({ ...catalog, cloud: [imageId] }, "visual"),
	undefined,
);
for (const limit of [
	{ paused: true },
	{ recent: 5 },
	{ used: 20 },
	{ reserved: 240000 },
]) {
	const capped = { ...catalog, quotas: [{ ...quota, ...limit }] };
	assert.equal(studioModel(capped, "story"), shot);
	assert.equal(
		studioModel({ ...capped, disabled: [shot, preferred] }, "story"),
		undefined,
	);
}
console.log(
	"PASS Studio task routing, disabled, paused, RPM/TPM/RPD, capability and exhaustion",
);
const gpt = "openai:gpt-5.4",
	mini = "openai:gpt-5.4-mini",
	nano = "openai:gpt-5.4-nano";
const openCatalog = {
	...catalog,
	cloud: [nano, mini, gpt, "openai:gpt-5.3-codex"],
};
for (const task of ["script", "story"])
	assert.equal(studioModel(openCatalog, task), gpt);
for (const task of ["shot", "motion", "visual"])
	assert.equal(studioModel(openCatalog, task), mini);
for (const task of ["caption", "ideas"])
	assert.equal(studioModel(openCatalog, task), nano);
assert.equal(studioModel({ ...openCatalog, disabled: [gpt] }, "story"), mini);
assert.equal(
	studioModel({ ...openCatalog, disabled: [gpt, mini] }, "story"),
	undefined,
);
assert.equal(
	studioModel(
		{ ...openCatalog, cloud: [], defaults: { ...studioInitial, script: gpt } },
		"story",
	),
	undefined,
);
assert.equal(
	studioModel(
		{ ...openCatalog, cloud: [...openCatalog.cloud, story] },
		"story",
	),
	story,
);
assert.equal(studioModel(openCatalog, "image"), undefined);
console.log(
	"PASS GPT-5.4 family routing, locked models, fallback and isolation",
);
const legacy = {
	...studioInitial,
	script: "qwen3-1.7b",
	image: "LCM DreamShaper v7",
	voice: "Piper vais1000",
};
assert.deepEqual(apiDefaults(legacy, [], []), studioInitial);
assert.equal(
	apiDefaults(legacy, ["openai:gpt-test", preferred], []).script,
	preferred,
);
assert.equal(apiDefaults(legacy, [preferred], [preferred]).script, "manual");
assert.equal(
	apiDefaults({ ...legacy, script: "openai:gpt-test" }, [preferred], []).script,
	"openai:gpt-test",
);
const original = globalThis.fetch;
const key = randomUUID();
const text = "A slow pan across a coffee cup.";
try {
	for (const [provider, host, model] of [
		["openai", "api.openai.com", "gpt-test"],
		["openai", "api.openai.com", "gpt-5.4"],
		["openai", "api.openai.com", "gpt-5.4-mini"],
		["openai", "api.openai.com", "gpt-5.4-nano"],
		["anthropic", "api.anthropic.com", "claude-test"],
		["gemini", "generativelanguage.googleapis.com", "gemini-test"],
	]) {
		const id = `${provider}:${model}`;
		const content = JSON.stringify({ text });
		let calls = 0;
		globalThis.fetch = async (url, opts) => {
			calls++;
			assert.equal(new URL(url).hostname, host);
			assert.ok(!url.includes(key));
			assert.equal(opts.redirect, "error");
			assert.ok(Object.values(opts.headers).some((x) => x.includes(key)));
			if (!opts.body)
				return Response.json(
					provider === "gemini"
						? {
								models: [
									{
										name: `models/${model}`,
										supportedGenerationMethods: ["generateContent"],
									},
								],
							}
						: { data: [{ id: model }, { id: "https://invalid" }] },
				);
			assert.ok(!opts.body.includes(key));
			if (provider === "openai") {
				const body = JSON.parse(opts.body);
				assert.equal(new URL(url).pathname, "/v1/chat/completions");
				assert.equal(body.model, model);
				assert.equal(body.store, false);
				assert.equal(body.response_format.type, "json_object");
			}
			if (provider === "gemini")
				return Response.json({
					candidates: [{ content: { parts: [{ text: content }] } }],
					usageMetadata: { totalTokenCount: 42 },
				});
			if (provider === "anthropic")
				return Response.json({
					content: [{ type: "text", text: content }],
					usage: { input_tokens: 40, output_tokens: 2 },
				});
			return Response.json({
				choices: [{ message: { content } }],
				usage: { total_tokens: 42 },
			});
		};
		assert.deepEqual(await listModels(provider, key), [id]);
		const cmd = {
			task: "motion",
			text: "coffee",
			model: id,
			runId: randomUUID(),
			itemId: randomUUID(),
			version: 1,
			consent: true,
		};
		await assert.rejects(() => generate(cmd));
		const output = await generate(cmd, { provider, model, key });
		assert.deepEqual(output, {
			tokens: 42,
			result: { task: "motion", model: id, text },
		});
		assert.equal(calls, 2);
	}
	for (const [provider, model] of [
		["openai", "gpt-image-1"],
		["gemini", "gemini-nano-banana-3"],
	]) {
		const data = `/9j/${Buffer.alloc(150).toString("base64")}`;
		globalThis.fetch = async (url, opts) => {
			assert.equal(opts.redirect, "error");
			assert.ok(!url.includes(key));
			if (!opts.body)
				return Response.json(
					provider === "gemini"
						? {
								models: [
									{
										name: `models/${model}`,
										supportedGenerationMethods: ["generateContent"],
									},
								],
							}
						: { data: [{ id: model }] },
				);
			assert.ok(
				url.endsWith(
					provider === "gemini" ? ":generateContent" : "/images/generations",
				),
			);
			return Response.json(
				provider === "gemini"
					? {
							candidates: [
								{
									content: {
										parts: [{ inlineData: { mimeType: "image/jpeg", data } }],
									},
								},
							],
						}
					: { data: [{ b64_json: data }] },
			);
		};
		const id = `${provider}:${model}`;
		assert.deepEqual(await listModels(provider, key), [id]);
		const cmd = { task: "image", text, model: id };
		await assert.rejects(() => generate(cmd));
		assert.equal(
			(await generate(cmd, { provider, model, key })).result.data,
			data,
		);
	}
	console.log("PASS image routing and offline image response formats");
	for (const name of [
		"gemini-3.8-flash",
		"gemini-3.6-flash",
		"gemini-4-hydrogen",
		"gemini-helium",
	]) {
		globalThis.fetch = async (_url, options) => {
			assert.equal(
				JSON.parse(options.body).generationConfig.thinkingConfig.thinkingLevel,
				"low",
			);
			return Response.json({
				candidates: [
					{
						content: {
							parts: [
								{ thought: true, text: "skip" },
								{ text: JSON.stringify({ text: "Blue boat" }) },
							],
						},
					},
				],
			});
		};
		const sample = await generate(
			{
				task: "visual",
				text: "Boat",
				model: `gemini:${name}`,
				runId: randomUUID(),
				consent: true,
			},
			{ provider: "gemini", model: name, key },
		);
		assert.equal(sample.result.text, "Blue boat");
	}
	globalThis.fetch = async (url, opts) => {
		assert.equal(
			url,
			"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
		);
		assert.match(
			JSON.parse(opts.body).systemInstruction.parts[0].text,
			/challenge/,
		);
		return Response.json({
			candidates: [
				{
					content: {
						parts: [
							{
								text: JSON.stringify({
									challenge: "Bạn nhớ gì?",
									experiment: "Thử ghi nhớ.",
									contrast: "Hai góc nhìn.",
									recommended: "contrast",
									rationale: "Tương phản rõ",
									dialogue: "Tôi nhớ màu đỏ.",
									reveal: "Ảnh gốc có màu vàng.",
								}),
							},
						],
					},
				},
			],
		});
	};
	const creative = {
		task: "creative",
		mode: "ideas",
		model: preferred,
		instruction: "Viết năm hướng",
		count: 6,
		text: "Vali",
		runId: randomUUID(),
		itemId: randomUUID(),
		version: 1,
		consent: true,
	};
	await assert.rejects(() => generate({ ...creative, model: "qwen3-1.7b" }));
	const response = await generate(creative, {
		provider: "gemini",
		model: "gemini-3.5-flash-lite",
		key,
	});
	assert.equal(response.result.output.ideas.length, 5);
	assert.equal(response.result.output.recommended, 4);
	console.log(
		"PASS API-only defaults, disabled model, legacy defaults and Gemini creative",
	);
	const story = JSON.parse(
		readFileSync(
			new URL("../../specs/fixtures/creative-story.json", import.meta.url),
			"utf8",
		),
	);
	let raw = story;
	const route = { provider: "gemini", model: "gemini-3.5-flash-lite", key };
	globalThis.fetch = async (url, options) => {
		assert.equal(new URL(url).hostname, "generativelanguage.googleapis.com");
		const body = JSON.parse(options.body);
		assert.match(body.systemInstruction.parts[0].text, /Google Flow/);
		return Response.json({
			candidates: [{ content: { parts: [{ text: JSON.stringify(raw) }] } }],
		});
	};
	const runStory = async () =>
		(await generate({ ...creative, mode: "story", count: 3 }, route)).result;
	const result = await runStory();
	assert.equal(result.output.shots[1].narration, story.shots[1].loi_doc);
	assert.deepEqual(result.output.publication, story.publication);
	raw = {
		...story,
		shots: story.shots.map((s) => ({ ...s, visual: "Same duplicated frame" })),
	};
	assert.equal((await runStory()).reason, "INVALID_OUTPUT");
	const { camera, visual, motion, sound, chuyen_canh } = story.shots[1];
	raw = { shots: [{ camera, visual, motion, sound, chuyen_canh }] };
	const single = await generate({ ...creative, mode: "shot" }, route);
	assert.equal(single.result.output.shots[0].sound, sound);
	assert(!("narration" in single.result.output.shots[0]));
	console.log(
		"PASS storyboard, publication, single-shot direction and duplicate rejection",
	);
	const topic = JSON.parse(
		readFileSync(
			new URL("../../specs/fixtures/topic-output.json", import.meta.url),
			"utf8",
		),
	);
	for (const [provider, model] of [
		["openai", "gpt-5.4"],
		["gemini", "gemini-3.8-flash"],
	]) {
		globalThis.fetch = async (url, opts) => {
			const input = JSON.parse(opts.body);
			assert.match(JSON.stringify(input), /coffee/);
			const text = JSON.stringify(editorialFixture({ shots: topic.shots }));
			return Response.json(
				provider === "gemini"
					? { candidates: [{ content: { parts: [{ text }] } }] }
					: { choices: [{ message: { content: text } }] },
			);
		};
		const output = await generate(
			{
				...creative,
				mode: "topic",
				model: provider + ":" + model,
				text: JSON.stringify({
					topic: "coffee",
					pace: 4,
					direction: "",
					style: "",
				}),
			},
			{ provider, model, key },
		);
		assert.deepEqual(output.result.output, topic);
	}
	console.log("PASS Gemini and GPT topic to scenes offline");
	const sky = editorialFixture(
		JSON.parse(readFileSync("tests/fixtures/sky-example.json", "utf8")),
	);
	const requestSky = () =>
		generate(
			{
				...creative,
				mode: "topic",
				instruction: knowledgeStory,
				packId: "knowledge@1",
				text: JSON.stringify({
					topic: "Tại sao bầu trời lại có màu xanh?",
					pace: 6,
					style: "",
					direction: "",
				}),
			},
			route,
		);
	globalThis.fetch = async (_, opts) => {
		assert.match(
			JSON.parse(opts.body).systemInstruction.parts[0].text,
			/observe/,
		);
		return Response.json({
			candidates: [{ content: { parts: [{ text: JSON.stringify(sky) }] } }],
		});
	};
	const completeSky = await requestSky();
	assert.equal(completeSky.result.output.shots.length, 18);
	delete sky.answer;
	assert.equal((await requestSky()).result.reason, "INVALID_OUTPUT");
	console.log("PASS knowledge sections and incomplete explanation rejection");
	const workspaceId = randomUUID();
	const provider = "openai";
	const id = "openai:gpt-test";
	const master = Buffer.from(randomUUID().replaceAll("-", ""));
	process.env.STUDIO_VAULT_KEY = master.toString("hex");
	process.env.AI_COST_POLICY = "FREE_ONLY";
	const row = {
		provider,
		workspaceId,
		revision: 2,
		checkedAt: new Date(),
		models: [id],
		credential: seal(
			master,
			JSON.stringify(["studio-v1", workspaceId, provider]),
			key,
		),
	};
	const vault = new Providers({
		db: { studioProvider: { findUnique: async () => row } },
	});
	process.env.STUDIO_VERIFIED_FREE = "";
	await assert.rejects(() => vault.resolve(workspaceId, id));
	process.env.STUDIO_VERIFIED_FREE = `${workspaceId}:2:${id}`;
	assert.equal((await vault.resolve(workspaceId, id)).key, key);
	row.revision = 3;
	await assert.rejects(() => vault.resolve(workspaceId, id));
	row.revision = 2;
	row.checkedAt = new Date(0);
	await assert.rejects(() => vault.resolve(workspaceId, id));
	const db = vault.infra.db;
	vault.admin = async () => ({ membershipId: "test" });
	vault.view = async () => ({});
	db.$transaction = async (cb) =>
		cb({
			studioProvider: {
				updateMany: async ({ where, data }) => {
					assert.equal(row.revision, where.revision);
					if ("checkedAt" in where)
						assert.equal(where.checkedAt, row.checkedAt);
					Object.assign(row, data);
					return { count: 1 };
				},
			},
			auditEvent: { create: async () => {} },
		});
	const change = (action) =>
		vault.change(
			"session",
			workspaceId,
			{ provider, action, revision: row.revision, key },
			"user",
		);
	globalThis.fetch = async () => Response.json({ data: [{ id: "gpt-test" }] });
	await change("check");
	assert.equal(row.revision, 2);
	assert.equal((await vault.resolve(workspaceId, id)).key, key);
	globalThis.fetch = async () => new Response(null, { status: 403 });
	await assert.rejects(() => change("check"));
	await assert.rejects(() => vault.resolve(workspaceId, id));
	globalThis.fetch = async () => Response.json({ data: [{ id: "gpt-test" }] });
	await change("check");
	assert.equal((await vault.resolve(workspaceId, id)).key, key);
	await change("save");
	await change("check");
	assert.equal(row.revision, 3);
	await assert.rejects(() => vault.resolve(workspaceId, id));
	await change("remove");
	assert.equal(row.revision, 4);
	console.log("PASS refresh, fail closed, retry and key replacement");
	console.log("PASS three offline provider protocols, no real API calls");
} finally {
	globalThis.fetch = original;
}
