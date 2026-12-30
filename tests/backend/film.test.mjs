import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Film, filmManifest, PlannerCommand } from "@ns/contracts";
import { sceneDigest } from "@ns/database";

const fixture = JSON.parse(
	readFileSync(
		new URL("../../specs/fixtures/film-manifest.json", import.meta.url),
	),
);
const scenes = fixture.map(({ text }) => ({
	image: Buffer.alloc(100).toString("base64"),
	voice: Buffer.alloc(3200).toString("base64"),
	imageSource: "test.jpg",
	voiceSource: "test.wav",
	subtitle: text,
}));
const command = {
	action: "story",
	version: 1,
	rights: true,
	itemId: randomUUID(),
	scenes,
};
test("A04 • ordered manifest covers exactly one minute", () => {
	assert.deepEqual(filmManifest(Film.parse({ scenes }).scenes), fixture);
	assert.equal(fixture.at(-1).startMs + fixture.at(-1).durationMs, 60000);
	assert.deepEqual(PlannerCommand.parse(command), command);
});
test("A04 • six bounded scenes, source and rights required", () => {
	for (const invalid of [
		{ rights: false },
		{ version: 0 },
		{ scenes: scenes.slice(1) },
		{ scenes: scenes.concat(scenes[0]) },
	])
		assert.equal(
			PlannerCommand.safeParse({ ...command, ...invalid }).success,
			false,
		);
	for (const invalid of [
		{ voice: "broken" },
		{ image: "!".repeat(140) },
		{ voiceSource: " " },
		{ imageSource: "" },
		{ subtitle: "\n" },
		{ subtitle: "a\nb" },
		{ subtitle: "a".repeat(113) },
	])
		assert.equal(
			Film.safeParse({
				scenes: [{ ...scenes[0], ...invalid }, ...scenes.slice(1)],
			}).success,
			false,
		);
});
test("A04 • changing a source or subtitle invalidates the scene key", () => {
	const scene = {
		...scenes[0],
		image: Buffer.from([0]),
		voice: Buffer.from([1]),
	};
	assert.equal(sceneDigest(scene), sceneDigest({ ...scene }));
	for (const delta of [
		{ subtitle: "Edit" },
		{ image: Buffer.from([1]) },
		{ voice: Buffer.from([0]) },
		{ imageSource: "new.jpg" },
		{ voiceSource: "new.wav" },
	])
		assert.notEqual(sceneDigest(scene), sceneDigest({ ...scene, ...delta }));
});
