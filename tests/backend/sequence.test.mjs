import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
	BoardSave,
	divideText,
	emptyRules,
	imageDirection,
	knowledgeStory,
	materialize,
	parseTopicResponse,
	productionBrief,
	Sequence,
	SequenceOutput,
	sequenceFrames,
	sequenceInput,
	sequenceManifest,
	sequencePrompt,
	sequenceSystem,
	TopicBrief,
	TopicOutput,
	topicPlan,
	topicResponseSchema,
	topicRoute,
	PackId,
	ProductionRules,
	topicSystem,
	words,
} from "@ns/contracts";

test("flexible storyboard preserves a long text and existing board", () => {
	const original = JSON.parse(
		readFileSync("specs/fixtures/storyboard.json", "utf8"),
	);
	const legacy = BoardSave.parse(original);
	const source = Array.from({ length: 10 }, (_, chapter) =>
		Array.from(
			{ length: 8 },
			(_, i) =>
				"Câu kể thứ " +
				i +
				" của chương số " +
				chapter +
				" vẫn giữ nguyên lời.",
		).join(" "),
	).join("\n\n");
	const shots = divideText(source, 4);
	assert.equal(shots.length, 80);
	assert.deepEqual(
		words(shots.map((s) => s.narration).join(" ")),
		words(source),
	);
	const frames = sequenceFrames(shots);
	assert.equal(frames.at(-1).chapterNo, 10);
	assert.equal(frames.at(-1).sceneNo, 40);
	assert.ok(frames.at(-1).endMs > 60000);
	for (const [i, f] of frames.entries())
		assert.equal(f.startMs, frames[i - 1]?.endMs ?? 0);
	const sequence = { source, shots, pace: 4 };
	const next = BoardSave.parse({
		...legacy,
		board: { ...legacy.board, sequence },
	});
	assert.deepEqual(next.board.shots, legacy.board.shots);
	assert.ok(
		!Sequence.safeParse({ ...sequence, shots: shots.slice(1) }).success,
	);
	assert.ok(
		!Sequence.safeParse({
			...sequence,
			shots: shots.map((s) => ({ ...s, id: shots[0].id })),
		}).success,
	);
	assert.throws(() => divideText("Câu. ".repeat(501), 4));
});
test("AI cuts cover every word in order with no dropped suffix", () => {
	const source = Array.from({ length: 275 }, (_, n) => "t" + n).join(" ");
	const plan = { source, shots: [], pace: 4 };
	const cut = (through) => ({
		through,
		chapter: "Mở đầu",
		scene: "Sân ga",
		visual: "A quiet platform",
		motion: "Slow pan",
	});
	const input = sequenceInput(plan, "", "");
	for (const ends of [[10, 11], [12, 12], [13, 11], [36, 120], [121]])
		assert.throws(() => materialize(input, { shots: ends.map(cut) }));
	while (plan.shots.map((x) => x.narration).join(" ") !== source) {
		const text = sequenceInput(plan, "", "");
		const { tokens, previous } = JSON.parse(text);
		assert.deepEqual(previous, plan.shots.at(-1) ?? null);
		const shots = Array.from(
			{ length: Math.ceil(tokens.length / 12) },
			(_, i) => cut(Math.min(tokens.length, (i + 1) * 12)),
		);
		plan.shots.push(
			...materialize(text, SequenceOutput.parse({ mode: "sequence", shots })),
		);
		Sequence.parse(plan);
	}
	assert.equal(sequenceFrames(plan.shots).at(-1).sceneNo, 1);
});

test("series follows the episode and movement stops at scene cuts", () => {
	const {
		board: { sequence: plan },
	} = BoardSave.parse(
		JSON.parse(readFileSync("specs/fixtures/storyboard-sequence.json", "utf8")),
	);
	const first = { ...plan.shots[0], motion: "Raise the cup" };
	const pair = { ...plan, shots: [first, { ...first, scene: first.scene }] };
	assert.match(imageDirection(pair, 1), /Raise the cup/);
	pair.shots[1].scene = "Outside";
	assert.doesNotMatch(imageDirection(pair, 1), /Raise the cup/);
	assert.match(imageDirection(pair, 1), /Mai, kính tròn/);
	assert.equal(
		Sequence.safeParse({
			...plan,
			series: { ...plan.series, cast: "a".repeat(361) },
		}).success,
		false,
	);
});

test("manifest must use complete narration and approved images in order", () => {
	const source = Array.from({ length: 9 }, (_, n) => "Lời kể " + n + ".").join(
		"\n\n",
	);
	const shots = divideText(source, 4).map((s) => ({
		...s,
		image: { digest: "a".repeat(64), approved: true },
	}));
	const plan = { source, pace: 4, shots };
	const scope = {
		workspaceId: "test",
		itemId: crypto.randomUUID(),
		itemVersion: 2,
		revision: 4,
	};
	shots[0].image.clipDigest = "e".repeat(64);
	shots[0].voiceDigest = "d".repeat(64);
	const result = sequenceManifest(plan, scope);
	assert.equal(result.shots[0].clipDigest, shots[0].image.clipDigest);
	assert.equal(result.shots[1].clipDigest, undefined);
	assert.equal(result.shots[0].voiceDigest, shots[0].voiceDigest);
	assert.equal(result.shots[1].voiceDigest, undefined);
	assert.equal(result.shots.length, 9);
	assert.equal(
		result.durationMs,
		shots.reduce((n, x) => n + x.durationMs, 0),
	);
	assert.equal(result.shots[1].startMs, shots[0].durationMs);
	assert.equal(
		sequenceManifest({ ...plan, shots: shots.slice(0, -1) }, scope),
		null,
	);
	assert.equal(
		sequenceManifest(
			{
				...plan,
				shots: shots.map((x, i) => (i === 1 ? { ...x, image: undefined } : x)),
			},
			scope,
		),
		null,
	);
	shots[5].image.approved = false;
	assert.equal(sequenceManifest(plan, scope), null);
	assert.throws(() =>
		sequenceManifest({ ...plan, shots: [shots[0], shots[0]] }, scope),
	);
});

test("series wardrobe, named cast, shot override and empty locations", () => {
	const source = "Mai nhìn chiếc cốc.";
	const shots = divideText(source, 4);
	const mai = {
		id: crypto.randomUUID(),
		name: "Mai",
		appearance: "kính bạc",
		wardrobe: "áo len xanh",
	};
	const an = {
		id: crypto.randomUUID(),
		name: "An",
		appearance: "tóc ngắn",
		wardrobe: "áo vàng",
	};
	const series = {
		name: "Căn nhà",
		look: "Tông ấm",
		cast: "",
		setting: "Bếp cũ",
		characters: [mai, an],
	};
	const plan = { source, pace: 4, shots, series };
	assert.ok(Sequence.safeParse(plan).success);
	assert.match(imageDirection(plan, 0), /áo len xanh/);
	assert.doesNotMatch(imageDirection(plan, 0), /áo vàng/);
	shots[0].visual = "An opens the door";
	assert.match(imageDirection(plan, 0), /áo vàng/);
	assert.doesNotMatch(imageDirection(plan, 0), /kính bạc/);
	shots[0].visual = "A person at the door";
	shots[0].characters = [mai.id];
	shots[0].location = "Phố cổ";
	assert.match(imageDirection(plan, 0), /kính bạc/);
	assert.doesNotMatch(imageDirection(plan, 0), /Bếp cũ|áo vàng/);
	shots[0].characters = [];
	assert.doesNotMatch(imageDirection(plan, 0), /áo vàng|kính bạc/);
	assert.match(imageDirection(plan, 0), /Empty of people/);
	for (const ids of [[mai.id, mai.id], [crypto.randomUUID()]]) {
		shots[0].characters = ids;
		assert.equal(Sequence.safeParse(plan).success, false);
	}
});

test("sequence skill preserves required rules and isolates each context", () => {
	const a = sequenceSystem("Cận chất liệu");
	assert.ok(a.startsWith(sequencePrompt));
	assert.match(a, /Cận chất liệu/);
	assert.doesNotMatch(sequenceSystem("Theo chân nhân vật"), /Cận chất liệu/);
});

test("production rules respect series and empty shots, keep voice IDs private", () => {
	const plan = { source: "Một buổi sáng.", pace: 4, shots: [] };
	const rules = {
		...emptyRules,
		cast: "Thợ gốm",
		setting: "Sân đỏ",
		camera: "Góc cao",
		voiceId: "privateVoice",
		delivery: "Kể chậm",
	};
	assert.doesNotMatch(JSON.stringify(productionBrief(rules)), /privateVoice/);
	const text = sequenceInput(plan, "", "", rules);
	assert.doesNotMatch(text, /privateVoice|Kể chậm/);
	assert.match(text, /Sân đỏ/);
	plan.shots = divideText(plan.source, 4);
	const prompt = () => imageDirection(plan, 0, "", "", rules);
	assert.match(prompt(), /Thợ gốm/);
	plan.shots[0].characters = [];
	plan.shots[0].location = "Ngoài phố";
	assert.match(prompt(), /Góc cao/);
	assert.doesNotMatch(prompt(), /Thợ gốm|Sân đỏ|privateVoice/);
});

test("topic expands into distinct frames grouped by scene", () => {
	const output = JSON.parse(
		readFileSync("specs/fixtures/topic-output.json", "utf8"),
	);
	const plan = topicPlan({ pace: 4, shots: [], source: "" }, output);
	assert.deepEqual(
		sequenceFrames(plan.shots).map((f) => f.sceneNo),
		[1, 1, 2, 2],
	);
	assert.equal(new Set(plan.shots.map((s) => s.id)).size, 4);
	assert.equal(plan.source, output.shots.map((s) => s.narration).join(" "));
	assert.ok(
		!TopicBrief.safeParse({ topic: " ", pace: 4, style: "", direction: "" })
			.success,
	);
	for (const shots of [
		output.shots.slice(0, 1),
		output.shots.map((s) => ({ ...s, visual: "Same angle" })),
		output.shots.map((s) => ({ ...s, scene: "Same scene" })),
	]) {
		assert.ok(!TopicOutput.safeParse({ ...output, shots }).success);
	}
});

test("knowledge script follows an observation through a supported closing", () => {
	const raw = JSON.parse(
		readFileSync("tests/fixtures/sky-example.json", "utf8"),
	);
	const result = parseTopicResponse(knowledgeStory, raw);
	const plan = topicPlan({ pace: 6, source: "", shots: [] }, result);
	const frames = sequenceFrames(plan.shots);
	assert.equal(knowledgeStory.length <= 800, true);
	assert.equal(frames.length, 18);
	assert.equal(frames.at(-1).sceneNo, 8);
	assert.equal(frames.at(-1).chapterNo, 4);
	assert.ok(frames.at(-1).endMs > 60000);
	assert.deepEqual(topicResponseSchema(knowledgeStory).required, [
		"observe",
		"explain",
		"apply",
		"answer",
	]);
	assert.deepEqual(topicResponseSchema("custom").required, ["shots"]);
	assert.match(topicSystem(knowledgeStory), /cơ chế/);
	assert.doesNotMatch(topicSystem("custom"), /explain là trọng tâm/);
	for (const section of Object.keys(raw))
		assert.throws(() =>
			parseTopicResponse(knowledgeStory, { ...raw, [section]: [] }),
		);
	const bad = structuredClone(raw);
	bad.answer[1].narration = "Hãy thử đoán xem?";
	assert.throws(() => parseTopicResponse(knowledgeStory, bad));
	bad.answer[1].narration = raw.observe[0].narration;
	assert.throws(() => parseTopicResponse(knowledgeStory, bad));
	console.log("Sky duration in ms", frames.at(-1).endMs);
});

test("knowledge edits preserve schema, parsing and sequence revision", () => {
	const route = topicRoute("knowledge@1", "Vì sao ánh sáng bị tán xạ?");
	const changed = "Mở đầu bằng một quan sát mới.";
	assert.deepEqual(
		topicResponseSchema(changed, route),
		topicResponseSchema(knowledgeStory),
	);
	assert.match(topicSystem(changed, route), /điều kiện giới hạn/);
	assert.ok(topicSystem(changed, route).includes(changed));
	const raw = JSON.parse(
		readFileSync("tests/fixtures/sky-example.json", "utf8"),
	);
	const result = parseTopicResponse(changed, raw, route);
	assert.throws(() =>
		parseTopicResponse(changed, { shots: result.shots }, route),
	);
	const next = topicPlan({ pace: 6, source: "", shots: [] }, result, route);
	assert.deepEqual(
		Sequence.parse(JSON.parse(JSON.stringify(next))).route,
		route,
	);
	assert.deepEqual(
		topicResponseSchema(knowledgeStory, topicRoute("story@1", "story"))
			.required,
		["shots"],
	);
	assert.equal(
		ProductionRules.safeParse({ ...emptyRules, packId: "knowledge@99" })
			.success,
		false,
	);
	assert.equal(
		productionBrief({ ...emptyRules, packId: "knowledge@1" }).packId,
		undefined,
	);
});

test("topic domains and narrative intent are independent and ambiguous topics fall back", () => {
	const auto = (t) => topicRoute("auto@1", t);
	for (const [text, intent] of [
		["Nguyên lý động cơ", "explain"],
		["Lịch sử động cơ", "timeline"],
		["Cách lắp động cơ", "procedure"],
	]) {
		assert.equal(auto(text).domain, "science");
		assert.equal(auto(text).narrative, intent);
	}
	for (const [text, domain] of [
		["KÝ ỨC", "psychology"],
		["lạm phát", "economy"],
		["chiến tranh", "history"],
		["làm bánh", "practice"],
		["ký ức chiến tranh", "general"],
		["một điều mới", "general"],
	]) {
		const r = auto("Vì sao " + text.normalize("NFD") + "?");
		assert.equal(r.domain, domain);
		assert.equal(r.narrative, "explain");
	}
	assert.deepEqual(
		PackId.options.map(
			(p) => topicRoute(p, "Vì sao trí nhớ sai lệch?").narrative,
		),
		[
			"explain",
			"explain",
			"story",
			"explain",
			"procedure",
			"mystery",
			"product",
		],
	);
});
