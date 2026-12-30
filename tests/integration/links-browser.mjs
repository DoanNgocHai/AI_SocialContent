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
let browser, user;
try {
	user = await db.user.create({
		data: {
			email,
			passwordHash: await passwordHash(password),
			memberships: { create: { ...w, role: "OWNER" } },
		},
	});
	for (const name of ["facebook", "tiktok", "youtube"])
		await db.channel.create({
			data: { ...w, name, platform: name, externalId: name },
		});
	browser = await chromium.launch({ channel: "chrome", headless: true });
	const page = await browser.newPage();
	await page.goto(`${process.env.APP_BASE_URL}/workspaces`);
	await page.getByLabel("Email").fill(email);
	await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
	await page.getByRole("button", { name: "Đăng nhập" }).click();
	await page.getByLabel("Chọn workspace").selectOption({ label: ws.name });
	await page.getByRole("link", { name: "Tổng quan", exact: true }).click();
	const nav = page.locator(".sidebar > nav");
	const go = async (name) =>
		nav.getByRole("link", { name, exact: true }).click();
	const click = async (name) =>
		page.getByRole("button", { name, exact: true }).click();
	const wait = async (text) =>
		page.getByText(text, { exact: true }).first().waitFor();
	page.setDefaultTimeout(9000);
	await db.socialAccount.create({
		data: {
			...w,
			provider: "youtube",
			externalId: "youtube",
			name: "Hồ sơ thử",
			credential: "fixture",
			expiresAt: new Date(0),
		},
	});
	await go("Kênh đa nền tảng");
	await wait("Quản lý liên kết");
	await wait("Hồ sơ thử");
	await go("Sơ đồ kênh");
	await wait("Hồ sơ thử");
	await go("Kênh đa nền tảng");
	await page.getByRole("link", { name: "Quản lý liên kết" }).click();
	await page.locator(".oauth-actions").waitFor();
	for (const width of [390, 820, 1440])
		for (const colorScheme of ["light", "dark"]) {
			await page.setViewportSize({ width, height: 870 });
			await page.emulateMedia({ colorScheme });
			assert.ok(
				await page
					.locator(".oauth-actions")
					.evaluate((el) => el.scrollWidth <= el.clientWidth),
			);
		}
	await click("Ngắt liên kết");
	await page
		.locator(".oauth-actions")
		.getByRole("button", { name: "Hủy", exact: true })
		.click();
	assert.equal(await db.socialAccount.count({ where: w }), 1);
	await click("Ngắt liên kết");
	await click("Xác nhận ngắt");
	await page.locator(".oauth-actions").waitFor({ state: "detached" });
	assert.equal(await db.socialAccount.count({ where: w }), 0);
	assert.equal(await db.channel.count({ where: w }), 3);
	await page.reload();
	await wait("Chưa liên kết kênh nào");
	console.log(
		"PASS OAuth channel list, map, admin, cancel and disconnect across 6 layouts",
	);
} finally {
	await browser?.close();
	await db.$transaction([
		db.channel.deleteMany({ where: w }),
		db.auditEvent.deleteMany({ where: w }),
		db.membership.deleteMany({ where: w }),
		db.workspace.delete({ where: { id: ws.id } }),
	]);
	if (user) {
		await db.loginSession.deleteMany({ where: { userId: user.id } });
		await db.user.delete({ where: { id: user.id } });
	}
	await db.$disconnect();
}
