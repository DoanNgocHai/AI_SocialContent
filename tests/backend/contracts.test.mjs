import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
	Session,
	WorkspacePage,
	Health,
	ApiError,
	Login,
	Probe,
} from "@ns/contracts";
const schemas = { Session, WorkspacePage, Health, ApiError, Login, Probe };
const data = JSON.parse(readFileSync("specs/fixtures/p1.json", "utf8"));
for (const [name, value] of Object.entries(data)) {
	test(name, () => {
		assert.deepEqual(schemas[name].parse(value), value);
		assert.equal(
			schemas[name].safeParse({ ...value, passwordHash: "leak" }).success,
			false,
		);
	});
}
test("reject client roles and incomplete queue identities", () => {
	assert.equal(
		schemas.Login.safeParse({
			email: "a@example.test",
			password: "x",
			role: "OWNER",
		}).success,
		false,
	);
	assert.equal(schemas.Probe.safeParse({ workspaceId: "w1" }).success, false);
	assert.equal(
		schemas.Probe.safeParse({
			workspaceId: "w1",
			sessionId: "s1",
			role: "OWNER",
		}).success,
		false,
	);
});
