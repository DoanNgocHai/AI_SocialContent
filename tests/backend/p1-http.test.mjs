import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
	ApiError,
	Health,
	Login,
	Workspace,
	WorkspacePage,
} from "@ns/contracts";

const fixtures = JSON.parse(
	readFileSync(
		new URL("../../specs/fixtures/p1-http.json", import.meta.url),
		"utf8",
	),
);

test("P1 login, error, health and workspace examples match their public DTOs", () => {
	assert.deepEqual(Login.parse(fixtures.login), fixtures.login);
	for (const body of Object.values(fixtures.errors)) {
		assert.deepEqual(ApiError.parse(body), body);
	}
	for (const body of [fixtures.liveness, fixtures.degraded]) {
		assert.deepEqual(Health.parse(body), body);
	}
	assert.deepEqual(Workspace.parse(fixtures.workspace), fixtures.workspace);
	for (const body of [
		fixtures.emptyPage,
		fixtures.firstPage,
		fixtures.lastPage,
	]) {
		assert.deepEqual(WorkspacePage.parse(body), body);
	}
});

test("P1 DTOs reject non-boolean health flags and invalid pagination", () => {
	assert.equal(
		Health.safeParse({ status: "degraded", services: { redis: "false" } })
			.success,
		false,
	);
	assert.equal(
		WorkspacePage.safeParse({
			items: [...fixtures.firstPage.items, ...fixtures.lastPage.items],
			nextCursor: null,
		}).success,
		false,
	);
	assert.equal(
		WorkspacePage.safeParse({ items: [], nextCursor: "" }).success,
		false,
	);
});
