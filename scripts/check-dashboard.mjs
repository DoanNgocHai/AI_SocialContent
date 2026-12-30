import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { database, passwordHash } from "@ns/database";

const { chromium } = createRequire(import.meta.url)("playwright-core");
process.loadEnvFile();
const { APP_BASE_URL, API_BASE_URL, DATABASE_URL } = process.env;
const origin = new URL(APP_BASE_URL).origin;
const api = new URL(API_BASE_URL);
for (const url of [origin, api.href, DATABASE_URL]) {
	assert.ok(["localhost", "127.0.0.1"].includes(new URL(url).hostname));
}

const browser = await chromium.launch({ channel: "chrome", headless: true });
const db = database();
let account;
try {
	for (const width of [390, 768, 1440]) {
		for (const colorScheme of ["light", "dark"]) {
			const page = await browser.newPage({
				viewport: { width, height: 844 },
				colorScheme,
			});
			await page.goto(`${origin}/dashboard`);
			await page.locator('h2[data-state="ready"]').waitFor();
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= window.innerWidth,
				),
			);
			const refresh = page.getByRole("button", { name: "Kiểm tra lại" });
			await refresh.focus();
			const updated = page.waitForResponse(
				(response) =>
					response.url().includes("/dashboard") && response.status() === 200,
			);
			await page.keyboard.press("Enter");
			await updated;
			await refresh.waitFor();
			await page.keyboard.press("Control+k");
			await page.getByRole("dialog").waitFor();
			await page.keyboard.press("Escape");
			await page.getByRole("dialog").waitFor({ state: "hidden" });
			assert.equal(
				await page.evaluate(() =>
					document.activeElement.textContent.includes("Đi tới trang"),
				),
				true,
			);
			await page.goto(`${origin}/workspaces`);
			await page.getByRole("heading", { name: "Đăng nhập" }).waitFor();
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= window.innerWidth,
				),
			);
			console.log("layout", width, colorScheme, "PASS");
			await page.close();
		}
	}

	const password = randomUUID();
	account = await db.user.create({
		data: {
			email: `${randomUUID()}@example.test`,
			passwordHash: await passwordHash(password),
			memberships: {
				create: [
					{ role: "OWNER", workspace: { create: { name: "Bếp thử A" } } },
					{ role: "ANALYST", workspace: { create: { name: "Bếp thử B" } } },
				],
			},
		},
		include: { memberships: { include: { workspace: true } } },
	});
	const [first, second] = ["OWNER", "ANALYST"].map(
		(role) => account.memberships.find((item) => item.role === role).workspace,
	);
	const page = await browser.newPage();
	await page.goto(`${origin}/workspaces`);
	await page.getByLabel("Email").fill(account.email);
	await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
	await page.getByRole("button", { name: "Đăng nhập" }).click();
	const picker = page.getByLabel("Chọn workspace");
	await picker.selectOption(first.id);
	await page.getByRole("heading", { name: first.name }).waitFor();
	await picker.selectOption(second.id);
	await page.getByRole("heading", { name: second.name }).waitFor();
	assert.equal(
		await page.getByRole("heading", { name: first.name }).count(),
		0,
	);

	const firstUrl = new URL(`/api/v1/workspaces/${first.id}`, api).href;
	const secondUrl = new URL(`/api/v1/workspaces/${second.id}`, api).href;
	let release;
	let started;
	let complete;
	const waiting = new Promise((resolve) => {
		release = resolve;
	});
	const intercepted = new Promise((resolve) => {
		started = resolve;
	});
	const responded = new Promise((resolve) => {
		complete = resolve;
	});
	const cors = {
		"Access-Control-Allow-Origin": origin,
		"Access-Control-Allow-Credentials": "true",
	};
	const firstRoute = async (route) => {
		started();
		await waiting;
		await route
			.fulfill({
				json: { id: first.id, name: "Dữ liệu cũ", role: "OWNER" },
				headers: cors,
			})
			.catch(() => {});
		complete();
	};
	await page.route(firstUrl, firstRoute);
	await page.route(secondUrl, (route) =>
		route.fulfill({ status: 403, json: { code: "FORBIDDEN" }, headers: cors }),
	);
	await picker.selectOption(first.id);
	await intercepted;
	await picker.selectOption(second.id);
	await page.getByRole("alert").filter({ hasText: "không có quyền" }).waitFor();
	release();
	await responded;
	await page.unroute(firstUrl, firstRoute);
	assert.equal(
		await page.getByRole("heading", { name: "Dữ liệu cũ" }).count(),
		0,
	);
	const fresh = page.waitForResponse(
		(response) => response.url() === firstUrl && response.status() === 200,
	);
	await picker.selectOption(first.id);
	await fresh;
	await page.getByRole("heading", { name: first.name }).waitFor();
	await page.getByRole("button", { name: "Đăng xuất" }).click();
	await page.getByRole("heading", { name: "Đăng nhập" }).waitFor();
	assert.equal(
		await page.getByRole("heading", { name: first.name }).count(),
		0,
	);
	console.log("login, workspace switch, stale response, 403 and logout PASS");
} finally {
	await browser.close();
	try {
		if (account) {
			await db.$transaction([
				db.loginSession.deleteMany({ where: { userId: account.id } }),
				db.membership.deleteMany({ where: { userId: account.id } }),
				db.user.delete({ where: { id: account.id } }),
				db.workspace.deleteMany({
					where: {
						id: { in: account.memberships.map((item) => item.workspaceId) },
					},
				}),
			]);
		}
	} finally {
		await db.$disconnect();
	}
}
