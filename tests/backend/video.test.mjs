import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { storyboard, VideoTarget } from "@ns/contracts";
test("video target and deterministic scene timing", () => {
	const fixture = JSON.parse(
		readFileSync(
			new URL("../../specs/fixtures/video-target.json", import.meta.url),
		),
	);
	assert.deepEqual(VideoTarget.parse(fixture), fixture);
	assert.equal(
		VideoTarget.safeParse({ ...fixture, sessionId: "client-supplied" }).success,
		false,
	);
	const first = storyboard("Cảnh một\nCảnh hai");
	const second = storyboard("Cảnh một\nBản sửa");
	assert.deepEqual(first[0], second[0]);
	assert.notDeepEqual(first[1], second[1]);
	assert.equal(second[1].startMs, 4000);
});
