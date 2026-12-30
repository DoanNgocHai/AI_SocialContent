import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { createRequire } from "node:module";
import { database, passwordHash } from "@ns/database";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const { DATABASE_URL, APP_BASE_URL, API_BASE_URL } = process.env;
for (const url of [DATABASE_URL, APP_BASE_URL, API_BASE_URL])
	assert.ok(["localhost", "127.0.0.1"].includes(new URL(url).hostname));
assert.equal(new URL(DATABASE_URL).pathname, "/ns_video_test");
const db = database(),
	suffix = randomUUID(),
	email = `${suffix}@example.test`,
	password = randomUUID();
const ws = await db.workspace.create({ data: { name: `UI ${suffix}` } });
const w = { workspaceId: ws.id };
const guest = `guest-${suffix}@example.test`,
	existing = `prior-${suffix}@example.test`;
let browser;
try {
	const owner = await db.user.create({
		data: {
			email,
			passwordHash: await passwordHash(password),
			memberships: { create: { ...w, role: "OWNER" } },
		},
	});
	const prior = await db.user.create({
		data: { email: existing, passwordHash: await passwordHash(password) },
	});
	await db.auditEvent.createMany({
		data: Array.from({ length: 105 }, (_, i) => ({
			...w,
			actorId: owner.id,
			action: "fixture",
			resourceId: String(i),
		})),
	});
	browser = await chromium.launch({ channel: "chrome", headless: true });
	const page = await browser.newPage(),
		other = await browser.newPage();
	async function login(p, account) {
		await p.goto(`${APP_BASE_URL}/workspaces`);
		await p.getByLabel("Email", { exact: true }).fill(account);
		await p.getByLabel("Mật khẩu", { exact: true }).fill(password);
		const loggedIn = p.waitForResponse(
			(response) =>
				response.request().method() === "POST" &&
				response.url() === `${API_BASE_URL}/api/v1/session`,
		);
		await p.getByRole("button", { name: "Đăng nhập" }).click();
		assert.equal(
			(await loggedIn).status(),
			200,
			"Login before invitation workflow",
		);
		await p.getByLabel("Chọn workspace").selectOption({ label: ws.name });
	}
	await login(page, email);
	await page.goto(`${APP_BASE_URL}/workspaces/${ws.id}/operations`);
	const ops = `${API_BASE_URL}/api/v1/workspaces/${ws.id}/planner/operations`;
	const post = (data, url = ops) =>
		page.request.post(url, {
			headers: { Origin: APP_BASE_URL, "X-NextSocial": "1" },
			data,
		});
	const accept = (code, email, pass = password) =>
		post(
			{ code, email, password: pass },
			`${API_BASE_URL}/api/v1/invitations/accept`,
		);
	const click = (name) =>
		page.getByRole("button", { name, exact: true }).click();
	const first = await (await page.request.get(ops)).json();
	assert.equal(first.events.length, 100);
	const second = await (
		await page.request.get(`${ops}?cursor=${first.nextCursor}`)
	).json();
	assert.equal(second.nextCursor, null);
	assert.equal(
		new Set([...first.events, ...second.events].map((e) => e.id)).size,
		105,
	);
	await click("Trang sau");
	await page.getByText("Nhật ký hoạt động · Trang 2").waitFor();
	await page.getByRole("button", { name: "Trang trước" }).click();
	await page.getByLabel("Email người nhận").fill(guest);
	await page.getByLabel("Vai trò mời").selectOption("CREATOR");
	await click("Tạo mã mời");
	const code = await page.getByLabel("Mã vừa tạo").inputValue();
	assert.equal(code.length, 64);
	assert.ok(!(await (await page.request.get(ops)).text()).includes(code));
	await other.goto(`${APP_BASE_URL}/workspaces`);
	await other.getByText("Nhận lời mời workspace").click();
	await other.getByLabel("Địa chỉ nhận lời mời").fill(guest);
	await other.getByLabel("Mã mời", { exact: true }).fill(code);
	await other.getByLabel(/Thông tin đăng nhập/).fill(password);
	await other.getByRole("button", { name: "Tham gia workspace" }).click();
	await other
		.getByText("Đã tham gia workspace. Hãy đăng nhập ở trên.")
		.waitFor();
	assert.equal((await accept(code, guest)).status(), 403);
	await login(other, guest);
	assert.equal((await other.request.get(ops)).status(), 403);
	const target = await db.membership.findFirstOrThrow({
		where: { ...w, user: { email: guest } },
	});
	assert.equal(target.role, "CREATOR");
	assert.equal(await db.channelGrant.count({ where: w }), 0);
	await click("Làm mới quản trị");
	await page.getByLabel("Thành viên", { exact: true }).selectOption(target.id);
	await page.getByLabel("Vai trò thành viên").selectOption("REVIEWER");
	await click("Lưu vai trò");
	await page.getByText("Đã cập nhật vai trò.").waitFor();
	assert.equal(
		(await db.membership.findFirstOrThrow({ where: { ...w, id: target.id } }))
			.role,
		"REVIEWER",
	);
	const invite = { action: "invite", email: existing, role: "ANALYST" };
	assert.equal((await post({ ...invite, role: "OWNER" })).status(), 422);
	const cancelled = await (await post(invite)).json();
	await click("Làm mới quản trị");
	await click("Hủy lời mời");
	await page.getByText("Đã hủy lời mời.").waitFor();
	assert.equal((await accept(cancelled.code, existing)).status(), 403);
	const expired = await (await post(invite)).json();
	await db.invitation.updateMany({
		where: w,
		data: { expiresAt: new Date(0) },
	});
	assert.equal((await accept(expired.code, existing)).status(), 403);
	const current = await (await post(invite)).json();
	assert.equal(
		(await accept(current.code, existing, randomUUID())).status(),
		403,
	);
	assert.equal((await accept(current.code, existing)).status(), 200);
	assert.ok(
		(await db.user.findUniqueOrThrow({ where: { id: prior.id } }))
			.passwordHash === prior.passwordHash,
	);
	console.log(
		"PASS 105 events, invitations, role, login, cancel, expiry, replay, existing account",
	);
} finally {
	await browser?.close();
	const ids = (
		await db.user.findMany({
			where: { email: { in: [email, guest, existing] } },
			select: { id: true },
		})
	).map((u) => u.id);
	await db.$transaction([
		db.loginSession.deleteMany({ where: { userId: { in: ids } } }),
		db.membership.deleteMany({ where: w }),
		db.auditEvent.deleteMany({ where: w }),
		db.workspace.delete({ where: { id: ws.id } }),
		db.user.deleteMany({ where: { id: { in: ids } } }),
	]);
	await db.$disconnect();
}
