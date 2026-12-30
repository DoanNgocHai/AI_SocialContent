import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { database } from "@ns/database";

const { DATABASE_URL } = process.env;
const url = new URL(DATABASE_URL);
assert.equal(url.pathname, "/ns_video_test");
assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
function compose(...args) {
	return execFileSync(
		"docker",
		[
			"compose",
			"--env-file",
			".local/video-e2e/.env",
			"-p",
			"ns-video-test",
			...args,
		],
		{ encoding: "utf8", windowsHide: true },
	);
}
const name = compose("ps", "--format", "{{.Name}}", "worker").trim();
assert.match(name, /^ns-video-test-worker-\d+$/);
const db = database();
const id = randomUUID();
const w = { workspaceId: id };
let restart = false;
try {
	assert.equal(
		await db.plannedSlot.count({ where: { lease: { not: null } } }),
		0,
	);
	assert.ok(!compose("top", "worker").includes("ffmpeg -nostdin"));
	await db.workspace.create({ data: { id, name: "Worker recovery test" } });
	const member = await db.membership.create({
		data: {
			workspace: { connect: { id } },
			role: "OWNER",
			user: { create: { id, email: `${id}@example.test` } },
		},
	});
	const channel = await db.channel.create({
		data: { ...w, name: "recovery", platform: "youtube", externalId: id },
	});
	const channelId = channel.id;
	await db.plannedItem.create({ data: { ...w, id, channelId } });
	const revision = { ...w, itemId: id, version: 1 };
	await db.plannedRevision.create({
		data: {
			...revision,
			title: "Recovery",
			approvedBy: member.id,
			text: Array.from({ length: 30 }, (_, i) => `Cảnh ${i + 1}`).join("\n"),
		},
	});
	await db.plannedSlot.create({
		data: { ...revision, channelId, at: new Date(), scheduledBy: member.id },
	});
	const read = () => db.plannedSlot.findFirstOrThrow({ where: w });
	const start = Date.now();
	while (!(await read()).lease) {
		assert.ok(Date.now() - start < 20000);
		await wait(150);
	}
	while (!compose("top", "worker").includes("ffmpeg -nostdin")) {
		assert.ok(Date.now() - start < 25000);
		await wait(100);
	}
	restart = true;
	compose("stop", "--timeout", "0", "worker");
	const abandoned = await read();
	assert.ok(
		abandoned.lease && abandoned.nextAttemptAt && !abandoned.preparedAt,
	);
	assert.equal(abandoned.attempts, 1);
	assert.equal(await db.preparedVideo.count({ where: w }), 0);
	console.log("Interrupted FFmpeg, lease held. Waiting for automatic expiry.");
	compose("start", "worker");
	restart = false;
	let row = await read();
	while (!row.preparedAt) {
		assert.ok(Date.now() - start < 330000);
		assert.equal(row.preparationError, null);
		await wait(1200);
		row = await read();
	}
	assert.ok(row.preparedAt >= abandoned.nextAttemptAt);
	assert.equal(row.attempts, 2);
	assert.equal(row.lease, null);
	assert.equal(row.confirmedAt, null);
	const files = await db.preparedVideo.findMany({ where: w });
	assert.equal(files.length, 1);
	assert.equal(Buffer.from(files[0].file).toString("ascii", 4, 8), "ftyp");
	console.log(
		"PASS real FFmpeg interruption, automatic lease expiry, one MP4 after retry",
		Math.round((Date.now() - start) / 1000),
		"s",
	);
} finally {
	if (restart) compose("start", "worker");
	await db.$transaction([
		db.plannedSlot.deleteMany({ where: w }),
		db.plannedRevision.deleteMany({ where: w }),
		db.plannedItem.deleteMany({ where: w }),
		db.channel.deleteMany({ where: w }),
		db.membership.deleteMany({ where: w }),
		db.workspace.deleteMany({ where: { id } }),
		db.user.deleteMany({ where: { id, email: `${id}@example.test` } }),
	]);
	await db.$disconnect();
}
