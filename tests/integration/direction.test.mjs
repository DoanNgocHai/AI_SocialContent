import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { words, sequenceFrames, Sequence } from "@ns/contracts";
import { example, ballot } from "./direction-preview.mjs";
test("six approved lines expand to nine frames without changing the words or timing", async () => {
	const { research, story, prepare } = await example();
	const durations = [5800, 3400, 5701, 4100, 6491, 7723];
	const deck = prepare(durations);
	assert.equal(deck.frames.length, 9);
	const result = deck.reviewVisual(research, "visual-reader", ballot(deck));
	assert.equal(result.next, "READY_FOR_PREVIEW");
	const seq = Sequence.parse(result.sequence);
	assert.equal(seq.shots[0].visual, story.openingFrame);
	assert.deepEqual(
		words(seq.shots.map((s) => s.narration).join(" ")),
		words(story.copy.map((s) => s.narration).join(" ")),
	);
	assert.match(seq.shots[2].narration, /tám giờ bốn mươi,$/);
	for (const [i, duration] of durations.entries()) {
		const frames = deck.frames.filter((f) => f.line === i + 1);
		assert.equal(frames.at(-1).endMs - frames[0].startMs, duration);
	}
	assert.equal(
		sequenceFrames(seq.shots).at(-1).endMs,
		durations.reduce((a, b) => a + b, 0),
	);
	assert.equal(seq.shots[1].characters[0], seq.series.characters[0].id);
});
test("director cannot replace words, hide gaps or cut inside a time", async () => {
	const { plan, prepare } = await example();
	const line = plan.lines[2];
	line.frames[0].through = 10;
	assert.ok(prepare().issues.includes("time-split:3"));
	line.frames[0].through = 12;
	assert.ok(prepare().issues.includes("time-split:3"));
	line.frames[0].through = 13;
	line.frames[1].through--;
	assert.ok(prepare().issues.includes("incomplete-line:3"));
	line.frames[1].through = 13;
	assert.ok(prepare().issues.includes("boundary:4"));
	line.frames[0].narration = "invented";
	assert.throws(() => prepare());
});
test("bad links, unknown cast, disguised speculation and repeated images are detected", async () => {
	const { plan, prepare } = await example();
	const frame = plan.lines[1].frames[0];
	frame.start = "Đã rời bến";
	frame.characters = [randomUUID()];
	frame.visual = plan.lines[0].frames[0].visual.toUpperCase();
	frame.kind = "OBSERVATION";
	plan.lines[1].location = "Other place";
	assert.deepEqual(prepare().issues.sort(), [
		"character:2",
		"continuity:2",
		"duplicate:2",
		"hypothesis:2",
		"location:2",
	]);
});
test("changes to wardrobe, location, motion and timings invalidate ballots", async () => {
	const { plan, prepare, research } = await example();
	const report = ballot(prepare());
	for (const change of [
		() => {
			plan.series.characters[0].wardrobe = "Grey coat";
		},
		() => {
			plan.lines[4].location = "Other stop";
		},
		() => {
			plan.lines[3].frames[0].motion = "Track left";
		},
	]) {
		change();
		const deck = prepare();
		assert.notEqual(deck.digest, report.digest);
		assert.equal(
			deck.reviewVisual(research, "external", report).next,
			"REVIEW",
		);
	}
	const deck = prepare();
	const timed = prepare([5000, 3500, 6500, 3600, 6100, 8400]);
	assert.equal(
		timed.reviewVisual(research, "external", ballot(deck)).next,
		"REVIEW",
	);
});
test("self-review, partial coverage and duplicate frame reports cannot release a storyboard", async () => {
	const { prepare, research } = await example();
	const deck = prepare(),
		report = ballot(deck);
	for (const reviewer of ["DIRECTOR", "writer", " "])
		assert.equal(deck.reviewVisual(research, reviewer, report).next, "REVIEW");
	report.findings[1].frame = 1;
	assert.equal(deck.reviewVisual(research, "external", report).next, "REVIEW");
	report.findings.splice(1, 1);
	assert.equal(deck.reviewVisual(research, "external", report).next, "REVIEW");
});
test("visual feedback targets one frame and never changes the approved words", async () => {
	const { prepare, research, plan } = await example();
	const deck = prepare(),
		report = ballot(deck);
	Object.assign(report.findings[3], {
		plausibleMotion: false,
		fix: "Xe đi vào bến thay vì đi lùi.",
	});
	const result = deck.reviewVisual(research, "external", report);
	assert.equal(result.next, "DIRECT");
	assert.equal(result.findings[0].at, "frame 4");
	assert.equal(result.findings[0].problem, "plausibleMotion");
	plan.lines[2].frames[1].motion = "Red bus moves forward and stops.";
	const changed = prepare();
	assert.deepEqual(
		changed.frames.map((f) => f.narration),
		deck.frames.map((f) => f.narration),
	);
	assert.equal(
		changed.reviewVisual(research, "external", report).next,
		"REVIEW",
	);
	research[2].assumptions.push("New assumption");
	assert.equal(
		changed.reviewVisual(research, "external", ballot(changed)).next,
		"RESEARCH",
	);
});

test("superseded versions stay closed, and a failed duration check cannot pass", async () => {
	const { research, prepare, plan } = await example();
	const initial = prepare();
	plan.lines[2].frames[1].motion = "Pan toward the red bus.";
	const changed = prepare();
	assert.equal(
		initial.reviewVisual(research, "external", ballot(initial)).reason,
		"superseded",
	);
	assert.equal(
		changed.reviewVisual(research, "external", ballot(changed)).next,
		"READY_FOR_PREVIEW",
	);
	assert.ok(
		prepare([3500, 2500, 510, 5000, 7900, 6500]).issues.includes("too-short:4"),
	);
	assert.ok(prepare([1000]).issues.includes("duration"));
});
