import assert from "node:assert/strict";
import { request } from "node:http";
import test from "node:test";
import { dispatch, limits, serve } from "../../scripts/cli-accounts.mjs";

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

test("TEP CLI rejects wrong origin, host, workspace, session and non-owner", async (t) => {
	let dispatched = 0;
	const server = serve(
		"demo",
		null,
		(_ws, cookie, _ca, local) => local && cookie.endsWith("a"),
		async () => {
			dispatched++;
			return [200, {}];
		},
		true,
	);
	await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
	t.after(() => server.close());
	const base = {
		host: "127.0.0.1:44412",
		origin: "http://127.0.0.1:33006",
		"content-type": "application/json",
		"x-nextsocial": "1",
		cookie: "nextsocial_session=" + "a".repeat(64),
	};
	const check = (headers = {}, workspace = "demo") =>
		new Promise((resolve, reject) => {
			const req = request(
				{
					hostname: "127.0.0.1",
					port: server.address().port,
					path: "/api/v1/cli/" + workspace,
					method: "POST",
					headers: { ...base, ...headers },
				},
				(res) => {
					res.resume();
					resolve(res.statusCode);
				},
			);
			req.on("error", reject);
			req.end("{}");
		});
	assert.equal(await check({ origin: "http://127.0.0.1:33007" }), 403);
	assert.equal(await check({ host: "localhost:44412" }), 403);
	assert.equal(await check({}, "other"), 403);
	assert.equal(await check({ cookie: "" }), 401);
	assert.equal(
		await check({ cookie: "nextsocial_session=" + "b".repeat(64) }),
		403,
	);
	assert.equal(dispatched, 0);
	assert.equal(await check(), 200);
	assert.equal(dispatched, 1);
});
