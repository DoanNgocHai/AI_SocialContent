import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { ChannelPage, ConnectionPage } from "@ns/contracts";
import { database, passwordHash } from "@ns/database";

process.loadEnvFile();
const { API_BASE_URL, APP_BASE_URL, DATABASE_URL } = process.env;
for (const url of [API_BASE_URL, APP_BASE_URL, DATABASE_URL]) {
	assert.ok(["127.0.0.1", "localhost"].includes(new URL(url).hostname));
}
const api = `${API_BASE_URL}/api/v1`;
const headers = {
	"Content-Type": "application/json",
	Origin: APP_BASE_URL,
	"X-NextSocial": "1",
};

async function request(
	url,
	status,
	{ method = "GET", body, cookie, key = randomUUID() } = {},
) {
	const response = await fetch(url, {
		method,
		headers: {
			...headers,
			...(cookie ? { Cookie: cookie } : {}),
			"Idempotency-Key": key,
		},
		body: body === undefined ? undefined : JSON.stringify(body),
		signal: AbortSignal.timeout(8000),
	});
	assert.equal(response.status, status, `${method} ${new URL(url).pathname}`);
	return {
		body: await response.json(),
		cookie: response.headers.get("set-cookie")?.split(";")[0],
	};
}

test("P2 catalog CRUD, replay, audit and database-enforced workspace boundaries", {
	timeout: 45000,
}, async (t) => {
	const db = database();
	const workspaces = [];
	const users = [];
	t.after(async () => {
		try {
			for (const workspaceId of workspaces) {
				await db.$transaction([
					db.plannedSlot.deleteMany({ where: { workspaceId } }),
					db.plannedRevision.deleteMany({ where: { workspaceId } }),
					db.plannedItem.deleteMany({ where: { workspaceId } }),
					db.channel.deleteMany({ where: { workspaceId } }),
					db.channelGroup.deleteMany({ where: { workspaceId } }),
					db.brand.deleteMany({ where: { workspaceId } }),
					db.connection.deleteMany({ where: { workspaceId } }),
					db.auditEvent.deleteMany({ where: { workspaceId } }),
					db.idempotencyRecord.deleteMany({ where: { workspaceId } }),
					db.membership.deleteMany({ where: { workspaceId } }),
					db.workspace.delete({ where: { id: workspaceId } }),
				]);
			}
			await db.loginSession.deleteMany({ where: { userId: { in: users } } });
			await db.user.deleteMany({ where: { id: { in: users } } });
		} finally {
			await db.$disconnect();
		}
	});

	const own = (await db.workspace.create({ data: { name: "P2 test tenant" } }))
		.id;
	workspaces.push(own);
	const foreign = (
		await db.workspace.create({ data: { name: "P2 separate test tenant" } })
	).id;
	workspaces.push(foreign);
	const password = randomUUID();
	const hash = await passwordHash(password);
	async function account(role) {
		const email = `${randomUUID()}@example.test`;
		const user = await db.user.create({
			data: {
				email,
				passwordHash: hash,
				memberships: { create: { workspaceId: own, role } },
			},
			include: { memberships: true },
		});
		users.push(user.id);
		const { cookie } = await request(`${api}/session`, 200, {
			method: "POST",
			body: { email, password },
		});
		return { cookie, user };
	}
	const { cookie, user } = await account("OWNER");
	const viewer = await account("ANALYST");
	const call = (endpoint, status, options) =>
		request(`${api}/workspaces/${own}/${endpoint}`, status, {
			cookie,
			...options,
		});
	const add = (endpoint, body, status = 201, key) =>
		call(endpoint, status, { method: "POST", body, key });
	const update = (endpoint, body, status = 200) =>
		call(endpoint, status, { method: "PATCH", body });
	const remove = (endpoint, status = 200) =>
		call(endpoint, status, { method: "DELETE" });

	const runKey = randomUUID();
	const brandInput = { name: "Bếp thử" };
	const [initial, replay] = await Promise.all([
		add("brands", brandInput, 201, runKey),
		add("brands", brandInput, 201, runKey),
	]);
	const brand = initial.body;
	assert.deepEqual(replay.body, brand);
	await add("brands", { name: "Updated payload" }, 409, runKey);
	const events = await db.auditEvent.findMany({
		where: { workspaceId: own, action: "brands.create" },
	});
	assert.equal(events.length, 1);
	assert.equal(events[0].actorId, user.id);
	assert.equal(events[0].resourceId, brand.id);
	await update(`brands/${brand.id}`, { name: "Bếp thử cập nhật" });
	await update(`brands/${brand.id}`, {}, 422);

	const { body: connection } = await add("connections", {
		name: "Facebook thử",
		provider: "facebook",
	});
	await update(`connections/${connection.id}`, { name: "Facebook cập nhật" });
	await add(
		"connections",
		{ name: "Token injection", provider: "facebook", secretRef: "example" },
		422,
	);
	assert.equal(
		ConnectionPage.parse((await call("connections", 200)).body).items[0].mode,
		"simulation",
	);
	const alien = await db.channel.create({
		data: {
			workspaceId: foreign,
			platform: "facebook",
			externalId: "tenant-b",
			name: "Foreign",
		},
	});
	const channelInput = {
		platform: "facebook",
		externalId: "tenant-a",
		name: "Kênh thử",
		brandId: brand.id,
		connectionId: connection.id,
	};
	await add("channels", { ...channelInput, platform: "youtube" }, 422);
	const { body: channel } = await add("channels", channelInput);
	await add("channels", channelInput, 409);
	for (const provider of ["facebook", "tiktok", "youtube"]) {
		const target =
			provider === "facebook"
				? connection
				: (await add("connections", { name: provider, provider })).body;
		const endpoint = `connections/${target.id}/simulate-consent`;
		const key = randomUUID();
		const success = await add(endpoint, { outcome: "success" }, 200, key);
		assert.equal(success.body.status, "CONNECTED");
		if (provider === "facebook")
			assert.deepEqual(
				(await call("channels", 200)).body.items[0].capabilities,
				{ canSync: true, canPublishVideo: true },
			);
		assert.deepEqual(success.body.scopes, ["channels:read", "videos:publish"]);
		assert.deepEqual(
			(await add(endpoint, { outcome: "success" }, 200, key)).body,
			success.body,
		);
		await add(endpoint, { outcome: "denied" }, 409, key);
		await call(endpoint, 403, {
			cookie: viewer.cookie,
			method: "POST",
			body: { outcome: "success" },
		});
		await add(endpoint, { outcome: "unknown" }, 422);
		for (const [outcome, status] of [
			["expired", "EXPIRED"],
			["denied", "DISCONNECTED"],
		]) {
			const result = await add(endpoint, { outcome }, 200);
			assert.equal(result.body.status, status);
			assert.deepEqual(result.body.scopes, []);
		}
		if (provider === "facebook")
			assert.deepEqual(
				(await call("channels", 200)).body.items[0].capabilities,
				{ canSync: false, canPublishVideo: false },
			);
	}
	await update(
		`channels/${alien.id}`,
		{ name: "Invalid cross-tenant update" },
		404,
	);
	await remove(`brands/${brand.id}`, 409);
	await remove(`connections/${connection.id}`, 409);
	await add("groups", { name: "Foreign group", channelIds: [alien.id] }, 422);
	const { body: group } = await add("groups", {
		name: "Nấu ăn thử",
		channelIds: [channel.id],
	});
	await assert.rejects(
		db.channelGroupMember.create({
			data: { workspaceId: own, groupId: group.id, channelId: alien.id },
		}),
		{ code: "P2003" },
	);
	await update(`groups/${group.id}`, { channelIds: [] });
	await update(`groups/${group.id}`, { channelIds: [channel.id] });
	await update(`channels/${channel.id}`, { status: "PAUSED" });
	const current = ChannelPage.parse((await call("channels", 200)).body);
	assert.deepEqual(
		current.items.map((row) => [row.id, row.status, row.groupIds]),
		[[channel.id, "PAUSED", [group.id]]],
	);

	await request(`${api}/workspaces/${foreign}/channels`, 403, { cookie });
	const viewerCall = (endpoint, status, options) =>
		call(endpoint, status, { cookie: viewer.cookie, ...options });
	await viewerCall("brands", 403);
	await viewerCall("channels", 403, { method: "POST", body: channelInput });
	assert.deepEqual((await viewerCall("channels", 200)).body.items, []);
	const membershipId = viewer.user.memberships[0].id;
	await db.channelGrant.create({
		data: { workspaceId: own, membershipId, channelId: channel.id },
	});
	assert.deepEqual(
		(await viewerCall("channels", 200)).body.items.map(({ id }) => id),
		[channel.id],
	);
	await db.channelGrant.update({
		where: {
			workspaceId_membershipId_channelId: {
				workspaceId: own,
				membershipId,
				channelId: channel.id,
			},
		},
		data: { revokedAt: new Date() },
	});
	assert.deepEqual((await viewerCall("channels", 200)).body.items, []);

	await t.test(
		"approved revision and atomic multichannel scheduling",
		async () => {
			const a = (
				await add("channels", {
					name: "A",
					platform: "youtube",
					externalId: "schedule-a",
				})
			).body;
			const b = (
				await add("channels", {
					name: "B",
					platform: "youtube",
					externalId: "schedule-b",
				})
			).body;
			const itemId = randomUUID();
			const save = (cmd, status = 200) =>
				add("planner", { itemId, ...cmd }, status);
			const at = new Date(
				Math.ceil((Date.now() + 86400000) / 60000) * 60000,
			).toISOString();
			const slot = {
				action: "schedule",
				version: 1,
				channelIds: [a.id, b.id],
				at,
			};
			await save({
				action: "create",
				channelId: a.id,
				title: "A draft",
				text: "Original",
			});
			await save(slot, 409);
			await viewerCall("planner", 403, {
				method: "POST",
				body: { itemId, action: "approve", version: 1 },
			});
			await request(`${api}/workspaces/${foreign}/planner`, 403, { cookie });
			await save({ action: "approve", version: 1 });
			await save({ ...slot, channelIds: [a.id, alien.id] }, 404);
			await save({ ...slot, channelIds: [a.id, channel.id] }, 409);
			assert.equal((await call("planner", 200)).body.slots.length, 0);
			await save(slot);
			await save(slot, 409);
			await save({
				action: "edit",
				version: 1,
				title: "Second",
				text: "New text",
			});
			await save({ action: "approve", version: 1 }, 409);
			let view = (await call("planner", 200)).body;
			assert.equal(view.items[0].approved, false);
			assert.equal(view.slots.length, 2);
			assert.ok(
				view.slots.every(
					(s) => s.status === "NEEDS_REVIEW" && s.text === "Original",
				),
			);
			const { slotId, version } = view.slots[0];
			await add(
				"planner/batch",
				{ action: "confirm", slotId, at, version },
				409,
			);
			await add(
				"planner/batch",
				{
					action: "move",
					slotId,
					at,
					version,
					nextAt: new Date(Date.parse(at) + 60000).toISOString(),
				},
				409,
			);
			await save({ action: "approve", version: 2 });
			await save({ ...slot, version: 2 });
			view = (await call("planner", 200)).body;
			assert.ok(
				view.slots.every(
					(s) =>
						s.status === "SCHEDULED" &&
						s.version === 2 &&
						s.text === "New text",
				),
			);
			assert.equal((await viewerCall("planner", 200)).body.slots.length, 0);
		},
	);
	await remove(`channels/${channel.id}`);
	await remove(`groups/${group.id}`);
	await remove(`connections/${connection.id}`);
	await remove(`brands/${brand.id}`);
});
