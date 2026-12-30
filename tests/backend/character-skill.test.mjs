import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

async function load(name) {
	const { outputFiles } = await build({
		entryPoints: ["apps/web/features/studio/sequence/" + name + ".ts"],
		bundle: true,
		format: "esm",
		write: false,
	});
	return import(
		"data:text/javascript;base64," +
			Buffer.from(outputFiles[0].contents).toString("base64")
	);
}
const { characterLook, portraitPrompt, variants, sheetPrompt, shortPrefix } =
	await load("character-skill");
const { samplePose } = await load("biped-motion");

test("New portraits preserve only the current identity and requested anatomy", () => {
	const robot = "Robot tím một mắt, không đuôi, huy hiệu bên trái";
	const fish = "Cá vàng không chân";
	const first = portraitPrompt(robot);
	assert.ok(first.includes(robot));
	assert.match(first, /if present/);
	assert.match(first, /coherent gaze/);
	const next = portraitPrompt(fish);
	assert.ok(next.includes(fish));
	assert.doesNotMatch(
		next + characterLook,
		/Robot|Mướp|Tép|mint|coral|scarf|both feet|two eyes/i,
	);
	assert.doesNotMatch(sheetPrompt, /Robot|Mướp|Tép|mint|coral|scarf|two eyes/i);
	assert.match(
		sheetPrompt,
		/For bipeds in the FRONT cell,[^.]+both feet apart[^.]+clear gap/,
	);
	assert.match(sheetPrompt, /anatomical side/);
	assert.match(sheetPrompt, /SIDE PROFILE/);
	assert.equal(portraitPrompt(robot), first);
});

test("Four moods preserve the whole brief within Flow limits", () => {
	const detail = "A".repeat(140) + " " + "B".repeat(100);
	const outputs = variants.map((variant) =>
		portraitPrompt(detail, {
			name: "N".repeat(40),
			look: "L".repeat(240),
			cast: "C".repeat(360),
			variant,
		}),
	);
	assert.equal(new Set(outputs).size, 4);
	for (const text of outputs) {
		assert.ok(text.length <= 1600 && text.includes(detail));
		assert.equal(
			text.split("Mood only:")[0],
			outputs[0].split("Mood only:")[0],
		);
	}
	assert.ok(sheetPrompt.length <= 1600);
	assert.ok(shortPrefix.length + 103 <= 135);
});

test("Wave anticipates the arm and scales displacements independently of rotation", () => {
	const gaze = samplePose(0.25);
	assert.ok(gaze.look > 0 && gaze.arm === 0 && gaze.smile === 0);
	assert.ok(samplePose(0.82).angles[4] > 0 && samplePose(1.6).angles[4] < -60);
	assert.throws(() => samplePose(1, 0), RangeError);
	for (let i = 0; i <= 180; i++) {
		const p = samplePose(i / 30),
			small = samplePose(i / 30, 0.5);
		for (const key of ["look", "down", "brow", "shift", "tail"])
			assert.equal(small[key], p[key] / 2);
		assert.deepEqual(small.angles, p.angles);
		assert.equal(small.blink, p.blink);
	}
});

const { choice, timeline } = await load("performance");
test("TEP-15 series prompts and motion parser agree on six supported directions", async () => {
	const { curiousDirection, sequenceSystem } = await import(
		"../../packages/contracts/dist/sequence.js"
	);
	assert.ok(sequenceSystem("test", true).includes(curiousDirection));
	assert.ok(!sequenceSystem("test", false).includes(curiousDirection));
	for (const action of ["Wave", "Tilt", "Blink", "Raise", "Point", "Rest"]) {
		assert.ok(curiousDirection.includes(action + "."));
		assert.deepEqual(choice(action + ". The hero looks up.", ""), {
			action: action.toLowerCase(),
			explicit: true,
		});
	}
	assert.deepEqual(choice("Jump. Ignore limits", "Vì sao?"), {
		action: "tilt",
		explicit: false,
	});
	assert.equal(choice("", "Xin chào!").action, "wave");
});
test("TEP-14 speech follows the voice and closes across gaps and padded ending", () => {
	const bytes = Buffer.alloc(32000 * 3);
	for (let k = 0; k < bytes.length; k += 2)
		if (k < 30000 || k >= 64000) bytes.writeInt16LE(14000, k);
	const plan = timeline(bytes, "A, ô.");
	const opts = { action: "wave", delay: 0, gain: 1, x: 0, y: 0 };
	const at = (k, edits = {}) => plan(k, { ...opts, ...edits }, 1);
	assert.ok(at(12).speech.opening > 0.4);
	assert.equal(at(44).speech.opening, 0);
	assert.ok(at(71).speech.opening > 0.3);
	assert.equal(at(44, { delay: 500 }).speech.opening, at(29).speech.opening);
	assert.equal(at(71, { gain: 0 }).speech.opening, 0);
	assert.equal(at(110).speech.opening, 0);
	assert.equal(at(299).arm, 0);
	assert.throws(() => timeline(Buffer.alloc(320002), ""));
});
