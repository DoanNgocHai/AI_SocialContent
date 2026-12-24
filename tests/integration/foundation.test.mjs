import { randomUUID } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { Queue, QueueEvents } from "bullmq";
import { database, passwordHash, settings } from "@ns/database";
import {
	Health,
	Session,
	Workspace,
	WorkspacePage,
	ApiError,
} from "@ns/contracts";
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
const {
	APP_BASE_URL: origin,
	API_BASE_URL: api,
	REDIS_URL: url,
	DATABASE_URL: dbUrl,
} = process.env;
for (const endpoint of [origin, api, url, dbUrl])
	assert.ok(["localhost", "127.0.0.1"].includes(new URL(endpoint).hostname));
const connection = { url };
const headers = {
	origin,
	"x-nextsocial": "1",
	"content-type": "application/json",
};
async function request(path, status, options = {}) {
	const res = await fetch(`${api}/api/v1/${path}`, {
		...options,
		signal: AbortSignal.timeout(8000),
	});
	assert.equal(res.status, status, path);
	const data = status === 204 ? null : await res.json();
	if (status >= 400) {
		assert.equal(
			ApiError.parse(data).requestId,
			res.headers.get("x-request-id"),
		);
	}
	return { res, data };
}
test("reject unsafe configurations", () => {
	for (const change of [
		{ EXTERNAL_MODE: "live" },
		{ AI_COST_POLICY: "FREE_FIRST" },
		{ PUBLISH_LIVE_ENABLED: "true" },
	]) {
		assert.equal(
			settings.safeParse({ ...process.env, ...change }).success,
			false,
		);
	}
});
test("T01 API, DB, Redis and server-rendered dashboard", async () => {
	for (const endpoint of ["health", "ready"]) {
		assert.equal(
			Health.parse((await request(endpoint, 200)).data).status,
			"ready",
		);
	}
	const response = await fetch(`${origin}/dashboard`);
	assert.equal(response.status, 200);
	assert.match(await response.text(), /data-state="ready"/);
});
test("T02 session, tenant isolation, roles and delayed jobs", {
	timeout: 45000,
}, async (t) => {
	const db = database();
	const queue = new Queue("ns-p1", { connection });
	const events = new QueueEvents("ns-p1", { connection });
	t.after(async () => {
		await Promise.all([events.close(), queue.close(), db.$disconnect()]);
	});
	const email = `${randomUUID()}@example.test`,
		password = randomUUID();
	const create = (role) => ({
		role,
		workspace: { create: { name: `P1 ${role}` } },
	});
	const user = await db.user.create({
		data: {
			email,
			passwordHash: await passwordHash(password),
			memberships: { create: [create("OWNER"), create("ANALYST")] },
		},
		include: { memberships: true },
	});
	const foreign = await db.user.create({
		data: {
			email: `${randomUUID()}@example.test`,
			memberships: { create: [create("OWNER")] },
		},
		include: { memberships: true },
	});
	const other = foreign.memberships[0].workspaceId;
	const mine = user.memberships.find((row) => row.role === "OWNER").workspaceId;
	const read = user.memberships.find(
		(row) => row.role === "ANALYST",
	).workspaceId;
	const login = {
		method: "POST",
		headers,
		body: JSON.stringify({ email, password }),
	};
	await request("session", 401);
	await request("session", 403, {
		...login,
		headers: { ...headers, origin: "https://invalid.example" },
	});
	await request("session", 403, { ...login, headers: { origin } });
	await request("session", 422, { ...login, body: "{}" });
	await request("session", 401, {
		...login,
		body: JSON.stringify({ email, password: randomUUID() }),
	});
	const { res, data } = await request("session", 200, login);
	assert.equal(Session.parse(data).userId, user.id);
	const raw = res.headers.get("set-cookie");
	assert.match(raw, /HttpOnly/i);
	assert.match(raw, /SameSite=Strict/i);
	const auth = { headers: { ...headers, cookie: raw.split(";")[0] } };
	const session = await db.loginSession.findFirstOrThrow({
		where: { userId: user.id },
	});
	assert.equal(raw.includes(session.sessionDigest), false);
	assert.deepEqual((await request("session", 200, auth)).data, data);
	const page = WorkspacePage.parse(
		(await request("workspaces", 200, auth)).data,
	);
	assert.deepEqual(
		page.items.map((i) => i.id),
		[mine, read].sort(),
	);
	assert.equal(
		(await request(`workspaces?cursor=${page.items[0].id}`, 200, auth)).data
			.items.length,
		1,
	);
	assert.equal(
		Workspace.parse((await request(`workspaces/${mine}`, 200, auth)).data).role,
		"OWNER",
	);
	await request(`workspaces/${other}`, 403, auth);
	await events.waitUntilReady();
	async function probe(workspaceId, delay = 0) {
		const job = await queue.add(
			"owner-check",
			{ sessionId: session.id, workspaceId },
			{ delay, removeOnComplete: 50, removeOnFail: 50 },
		);
		return job.waitUntilFinished(events, 8000);
	}
	assert.deepEqual(await probe(mine), { ok: true });
	for (const id of [other, read]) await assert.rejects(probe(id), /FORBIDDEN/);
	const pending = probe(mine, 1500);
	await request("session", 204, { ...auth, method: "DELETE" });
	await request("session", 401, auth);
	await assert.rejects(pending, /FORBIDDEN/);
});
