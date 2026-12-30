import assert from "node:assert/strict";
import { test } from "node:test";
import { BoardShot } from "@ns/contracts";
import { examples } from "../../apps/web/features/studio/board/mandela.ts";

test("Mandela examples preserve evidence order and valid shot fields", () => {
	const openings = new Set();
	for (const example of Object.values(examples)) {
		assert.equal(example.shots.length, 6);
		openings.add(example.shots[0].narration);
		const reveal = example.shots.findIndex((s) => s.frame === "turn");
		assert.ok(reveal >= 0);
		for (const [i, { frame, point, ...row }] of example.shots.entries()) {
			BoardShot.parse({
				...row,
				id: crypto.randomUUID(),
				images: [],
				crop: 50,
				seconds: 10,
				verify: false,
				evidence: "",
				approved: false,
				locked: false,
			});
			assert.ok(point && frame && row.motion);
			if (i < reveal)
				assert.doesNotMatch(row.visual + " " + row.narration, /yellow|vàng/i);
			assert.doesNotMatch(row.visual, /red suitcase/);
		}
		assert.match(example.shots[reveal].visual, /mustard yellow suitcase/);
	}
	assert.equal(openings.size, 3);
});
