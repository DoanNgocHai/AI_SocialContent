import assert from "node:assert/strict";
import test from "node:test";
import { dispatch, limits } from "../../scripts/cli-accounts.mjs";

test("limits preserve zero, exclude invalid and private fields", () => {
	assert.deepEqual(
		limits("codex", {
			primary: { usedPercent: 100, windowDurationMins: 300, secret: "hidden" },
			secondary: { usedPercent: -1 },
		}),
		[{ label: "5 giờ", left: 0, reset: null }],
	);
	const quota = (n) =>
		limits("agy", {
			status: "SUCCESS",
			command: {
				data: {
					groups: [
						{ buckets: [{ id: "gemini-weekly", remaining_fraction: n }] },
					],
				},
			},
		});
	assert.equal(quota(0.311)[0].left, 31.1);
	assert.deepEqual(quota(null), []);
	assert.deepEqual(quota(1.2), []);
	assert.deepEqual(limits("codex", {}), []);
});
test("reject arbitrary command and extra arguments before launching CLI", async () => {
	for (const body of [
		null,
		[],
		{ login: "node" },
		{ login: "agy", args: ["logout"] },
		{ login: "__proto__" },
		{ login: "codex login" },
	]) {
		assert.deepEqual(await dispatch(body, () => assert.fail()), [400]);
	}
});
