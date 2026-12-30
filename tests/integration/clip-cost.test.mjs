import assert from "node:assert/strict";
import test from "node:test";
import { estimateOmni } from "../../apps/web/features/studio/sequence/clip-cost.ts";

test("Omni 360p estimates each missing frame before summing", () => {
	const ms = [
		3490, 2990, 4090, 2770, 4446, 5100, 5400, 4442, 3258, 6500, 3252, 3548,
		5100, 2663, 4437, 3231, 6169,
	];
	assert.equal(estimateOmni(ms).total, 81);
	assert.equal(estimateOmni(ms).held, 0);
	assert.deepEqual(
		estimateOmni(ms).seconds,
		[4, 3, 5, 3, 5, 6, 6, 5, 4, 7, 4, 4, 6, 3, 5, 4, 7],
	);
	assert.deepEqual(estimateOmni([1500, 3000, 3001, 10000, 12000]), {
		seconds: [3, 3, 4, 10, 10],
		total: 30,
		held: 1,
	});
	assert.equal(estimateOmni([]).total, 0);
	assert.throws(() => estimateOmni([NaN]));
});
