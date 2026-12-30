import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
	curiousCast,
	directTopic,
	imageDirection,
	ShotPlan,
	sequenceFrames,
	sequenceManifest,
	sequenceSystem,
	seriesBrief,
	topicPlan,
} from "@ns/contracts";

const fixture = (name) =>
	JSON.parse(readFileSync("specs/fixtures/" + name + ".json", "utf8"));
const first =
	"Trên sân thượng Mai nhẹ nhàng nâng chiếc bát kim loại lên trước mặt, rồi cô nhìn thấy cả một khoảng trời xanh trong mặt nước.";
function setup() {
	const direction = ShotPlan.parse(fixture("shot-plan"));
	const output = fixture("topic-output");
	output.shots[0].narration = first;
	output.shots[0].visual = "Mai raises a bowl on the rooftop";
	const base = { pace: 4, source: "", shots: [] };
	const build = () =>
		directTopic(base, output, undefined, undefined, direction);
	return { base, output, direction, build };
}
test("V01 extra frame conserves original narration, scene, duration and independent assets", () => {
	const { base, output, build } = setup();
	const original = topicPlan(base, output);
	const plan = build();
	assert.equal(plan.source, original.source);
	assert.equal(plan.shots.map((s) => s.narration).join(" "), plan.source);
	assert.deepEqual(
		sequenceFrames(plan.shots).map((f) => f.sceneNo),
		[1, 1, 1, 2, 2],
	);
	assert.equal(
		plan.shots[0].durationMs + plan.shots[1].durationMs,
		original.shots[0].durationMs,
	);
	assert.equal(new Set(plan.shots.map((s) => s.id)).size, 5);
	assert.match(plan.shots[1].narration, /^rồi cô nhìn/);
	assert.match(plan.shots[1].motion, /Rack focus/);
	for (const [i, s] of plan.shots.entries())
		s.image = { digest: String(i + 1).repeat(64), approved: true };
	const manifest = sequenceManifest(plan, {
		workspaceId: "workspace",
		itemId: crypto.randomUUID(),
		itemVersion: 1,
		revision: 1,
	});
	assert.equal(manifest.shots[1].imageDigest, "2".repeat(64));
	assert.equal(
		manifest.durationMs,
		sequenceFrames(original.shots).at(-1).endMs,
	);
});
test("V01 ambiguous, too short, time-splitting and duplicate cuts leave narration whole", () => {
	for (const anchor of [
		"Trên sân thượng",
		"không có trong bản",
		"mặt nước.",
		"cô nhìn thấy",
		"giờ hai mươi",
		"rồi cô nhìn",
	]) {
		const { direction, output, build } = setup();
		const cut = direction.lines[0].cuts[0];
		cut.startsWith = anchor;
		if (anchor === "cô nhìn thấy")
			output.shots[0].narration =
				"Một điều cô nhìn thấy là mây trắng, rồi cô nhìn thấy một vài đám mây xám.";
		if (anchor === "giờ hai mươi")
			output.shots[0].narration =
				"Cô ra sân khi đồng hồ điểm mười giờ hai mươi phút và dừng lại bên thềm.";
		if (anchor === "rồi cô nhìn") cut.visual = output.shots[1].visual;
		assert.equal(build().shots.length, 4);
	}
});
test("V02 same location and wardrobe within a scene, fresh context at a cut", () => {
	const { build } = setup();
	const plan = build();
	for (const i of [0, 1]) {
		assert.match(imageDirection(plan, i), /green water tank/);
		assert.match(imageDirection(plan, i), /indigo shirt/);
		assert.doesNotMatch(imageDirection(plan, i), /cream cardigan/);
	}
	assert.match(imageDirection(plan, 2), /Empty of people/);
	assert.doesNotMatch(imageDirection(plan, 2), /indigo shirt|cream cardigan/);
	assert.match(imageDirection(plan, 3), /Under the awning/);
	assert.doesNotMatch(imageDirection(plan, 3), /green water tank|indigo shirt/);
	plan.shots[2].characters = [plan.series.characters[1].id];
	assert.doesNotMatch(imageDirection(plan, 2), /Rack focus/);
});
test("V02 preserve an existing series and its character IDs across new projects", () => {
	const { base, build } = setup();
	const id = crypto.randomUUID();
	base.series = {
		name: "Đời thường",
		cast: "",
		setting: "Old town",
		look: "Film",
		characters: [
			{ name: "Mai", wardrobe: "olive jacket", appearance: "silver hair", id },
		],
	};
	for (const plan of [build(), build()]) {
		assert.deepEqual(plan.series, base.series);
		assert.deepEqual(plan.shots[1].characters, [id]);
		assert.match(imageDirection(plan, 1), /olive jacket/);
		assert.doesNotMatch(imageDirection(plan, 1), /indigo shirt/);
	}
});

test("Curious Character keeps the approved lead across episodes and excludes inserts", () => {
	const { base, build, output } = setup();
	const lead = {
		id: crypto.randomUUID(),
		name: "Mai",
		appearance: "Rái cá",
		wardrobe: "Mũ cam",
		portrait: "b".repeat(64),
	};
	base.series = {
		curious: true,
		characters: [lead],
		cast: "Tò mò",
		setting: "Sân thượng",
		look: "2D",
		name: "Mai",
	};
	const plan = build();
	assert.deepEqual(plan.series, base.series);
	assert.ok(!JSON.stringify(seriesBrief(plan.series)).includes(lead.portrait));
	assert.match(sequenceSystem("Test", true), /Curious Character/);
	assert.doesNotMatch(sequenceSystem("Test"), /Curious Character/);
	assert.deepEqual(curiousCast(base.series, "Mai Anh và Mai."), {
		characters: [lead.id],
	});
	assert.deepEqual(curiousCast(base.series, "Mailbox"), { characters: [] });
	output.shots[1].visual = "Water ripples";
	const direct = topicPlan(base, output);
	assert.deepEqual(direct.shots[0].characters, [lead.id]);
	assert.match(imageDirection(direct, 0), /Mũ cam/);
	assert.match(imageDirection(direct, 1), /No mascot/);
	assert.doesNotMatch(imageDirection(direct, 1), /Mũ cam/);
});
