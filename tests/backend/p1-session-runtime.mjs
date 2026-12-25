import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { ApiError } from "@ns/contracts";
import { database, passwordHash } from "@ns/database";

process.loadEnvFile();
const { API_BASE_URL, APP_BASE_URL, DATABASE_URL } = process.env;
for (const url of [API_BASE_URL, APP_BASE_URL, DATABASE_URL]) {
	assert.ok(["localhost", "127.0.0.1"].includes(new URL(url).hostname));
}

test("expired session returns the 401 envelope on read and logout", async (t) => {
	const db = database();
	const email = `${randomUUID()}@example.test`;
	const password = randomUUID();
	const user = await db.user.create({
		data: { email, passwordHash: await passwordHash(password) },
	});
	t.after(async () => {
		try {
			await db.loginSession.deleteMany({ where: { userId: user.id } });
			await db.user.delete({ where: { id: user.id } });
		} finally {
			await db.$disconnect();
		}
	});
	const endpoint = `${API_BASE_URL}/api/v1/session`;
	const headers = {
		origin: APP_BASE_URL,
		"x-nextsocial": "1",
		"content-type": "application/json",
	};
	const login = await fetch(endpoint, {
		method: "POST",
		headers,
		body: JSON.stringify({ email, password }),
		signal: AbortSignal.timeout(8000),
	});
	assert.equal(login.status, 200);
	const cookie = login.headers.get("set-cookie");
	assert.ok(/^nextsocial_session=/.test(cookie), "session cookie name");
	assert.ok(/(?:^|; )Max-Age=28800(?:;|$)/i.test(cookie), "eight-hour cookie");
	assert.ok(/(?:^|; )Path=\/api\/v1(?:;|$)/i.test(cookie), "API cookie path");
	assert.ok(/(?:^|; )HttpOnly(?:;|$)/i.test(cookie), "HttpOnly cookie");
	assert.ok(/(?:^|; )SameSite=Strict(?:;|$)/i.test(cookie), "strict cookie");
	headers.cookie = cookie.split(";")[0];
	const active = await fetch(endpoint, {
		headers,
		signal: AbortSignal.timeout(8000),
	});
	assert.equal(active.status, 200);
	const updated = await db.loginSession.updateMany({
		where: { userId: user.id },
		data: { expiresAt: new Date(0) },
	});
	assert.equal(updated.count, 1);
	for (const method of ["GET", "DELETE"]) {
		const response = await fetch(endpoint, {
			method,
			headers,
			signal: AbortSignal.timeout(8000),
		});
		assert.equal(response.status, 401, method);
		const error = ApiError.parse(await response.json());
		assert.equal(error.code, "UNAUTHORIZED");
		assert.equal(error.retryable, false);
		assert.equal(error.requestId, response.headers.get("x-request-id"));
	}
});
