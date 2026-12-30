import { execFileSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
import { database } from "@ns/database";
import { randomUUID } from "node:crypto";
const envFile = process.argv[2] ?? ".env";
process.loadEnvFile(envFile);
const {
	API_BASE_URL: base,
	APP_BASE_URL: web,
	COMPOSE_PROJECT_NAME: project,
	DATABASE_URL: dbUrl,
} = process.env;
assert.match(project ?? "", /^ns-p1-(local|ci|takeover)$/);
for (const url of [base, web, dbUrl])
	assert.ok(["localhost", "127.0.0.1"].includes(new URL(url).hostname));
function compose(...args) {
	execFileSync(
		"docker",
		["compose", "--env-file", envFile, "-p", project, ...args],
		{
			timeout: 160000,
			stdio: "inherit",
		},
	);
}
const db = database();
const row = await db.workspace.create({
	data: { name: `restart-${randomUUID()}` },
});
await db.$disconnect();
// Docker commands can block the event loop beyond the server keep-alive timeout.
function probe(url) {
	return fetch(url, {
		headers: { connection: "close" },
		signal: AbortSignal.timeout(8500),
	});
}
async function status(expected, service) {
	const response = await probe(`${base}/api/v1/ready`);
	assert.equal(response.status, expected);
	const data = await response.json();
	if (service) assert.equal(data.services[service], false);
	assert.equal((await probe(`${base}/api/v1/health`)).status, 200);
}
for (const service of ["redis", "postgres", "api"]) {
	try {
		compose("stop", service);
		await wait(600);
		if (service !== "api") await status(503, service);
		const res = await probe(`${web}/dashboard`);
		assert.equal(res.status, 200);
		assert.ok(
			(await res.text()).includes(
				service === "api" ? 'data-state="offline"' : 'data-state="degraded"',
			),
		);
		console.log(service, "outage detected");
	} finally {
		compose("up", "-d", "--wait", "--wait-timeout", "100");
	}
	await status(200);
}
compose("restart");
compose("up", "-d", "--wait", "--wait-timeout", "100");
await status(200);
const fresh = database();
assert.equal(
	(await fresh.workspace.findUniqueOrThrow({ where: { id: row.id } })).name,
	row.name,
);
await fresh.$disconnect();
console.log("Restart persistence OK");
