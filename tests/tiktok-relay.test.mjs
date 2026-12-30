import assert from "node:assert/strict";
import test from "node:test";
import { relay } from "../scripts/tiktok-relay.mjs";

test("TikTok relay only returns browser to the fixed local callback", async (t) => {
	const server = relay();
	await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
	t.after(() => server.close());
	const origin = `http://127.0.0.1:${server.address().port}`;
	const path = "/api/v1/integrations/tiktok/callback";
	const state = "a".repeat(64);
	const base = `${path}?state=${state}`;
	const get = (uri, method = "GET") =>
		fetch(origin + uri, { method, redirect: "manual" });
	for (const uri of ["/", "/api/v1/ready", "/workspaces"])
		assert.equal((await get(uri)).status, 404);
	assert.equal((await get(`${base}&code=x`, "POST")).status, 404);
	for (const uri of [
		path,
		base,
		`${base}&code=x&error=y`,
		`${base}&state=x&code=y`,
		`${path}?state=x&code=a`,
	])
		assert.equal((await get(uri)).status, 400);
	for (const value of ["code=x%2By%26z", "error=access_denied"]) {
		const res = await get(`${base}&${value}&next=https://example.com`);
		assert.equal(res.status, 303);
		assert.equal(
			res.headers.get("location"),
			`https://localhost:44409${base}&${value}`,
		);
		assert.equal(res.headers.get("cache-control"), "no-store");
		assert.equal(res.headers.get("referrer-policy"), "no-referrer");
	}
});
