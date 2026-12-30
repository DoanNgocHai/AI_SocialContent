import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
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
	for (const name of ["Channel A", "Channel B"])
		await db.channel.create({
			data: { ...w, name, platform: "youtube", externalId: name },
		});
	browser = await chromium.launch({ channel: "chrome", headless: true });
	const page = await browser.newPage();
	await page.goto(`${process.env.APP_BASE_URL}/workspaces`);
	await page.getByLabel("Email").fill(email);
	await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
	await page.getByRole("button", { name: "Đăng nhập" }).click();
	await page.getByLabel("Chọn workspace").selectOption({ label: ws.name });
	await page.getByRole("link", { name: "Nội dung và lịch" }).click();
	await page.getByLabel("Tiêu đề", { exact: true }).fill("Thử lịch");
	await page
		.getByRole("textbox", { name: "Nội dung", exact: true })
		.fill("Cảnh đầu\nBản đầu");
	await page.getByRole("button", { name: "Tạo nội dung", exact: true }).click();
	await page.getByRole("button", { name: "Duyệt phiên bản" }).click();
	await page.getByLabel("Channel A", { exact: true }).check();
	await page.getByLabel("Channel B", { exact: true }).check();
	await page.getByLabel("Thời gian theo múi giờ máy").fill("2035-05-01T10:00");
	await page.getByRole("button", { name: "Lên lịch", exact: true }).click();
	await page.getByText("Đã lưu lịch.", { exact: true }).waitFor();
	await page.reload();
	await page
		.getByText("Thử lịch · v1", { exact: true })
		.first()
		.waitFor({ state: "attached" });
	await page
		.getByLabel("Chọn nội dung")
		.selectOption({ label: "Thử lịch · v1" });
	const build = async (expected) => {
		const slot = page
			.getByRole("listitem")
			.filter({
				has: page.getByText("Xem nội dung đã lên lịch", { exact: true }),
			})
			.first();
		await slot.getByText("Xuất video và caption", { exact: true }).click();
		await slot.getByRole("button", { name: "Dựng video" }).click();
		const video = slot.getByRole("link", { name: "Tải MP4" });
		await video.waitFor({ timeout: 90000 });
		async function download(link) {
			const pending = page.waitForEvent("download");
			await link.click();
			return readFile(await (await pending).path());
		}
		const bytes = await download(video);
		assert.equal(bytes.subarray(4, 8).toString(), "ftyp");
		assert.match(
			(
				await download(slot.getByRole("link", { name: "Tải caption" }))
			).toString(),
			expected,
		);
		return {
			hash: createHash("sha256").update(bytes).digest("hex"),
			url: await video.getAttribute("href"),
		};
	};
	const original = await build(/Bản đầu/);
	await page
		.getByRole("textbox", { name: "Nội dung", exact: true })
		.fill("Cảnh đầu\nBản hai");
	await page.getByRole("button", { name: "Lưu bản sửa" }).click();
	await page
		.getByText("Cần duyệt và đặt lịch lại", { exact: false })
		.first()
		.waitFor();
	assert.equal(
		await page.getByText("Cần duyệt và đặt lịch lại", { exact: false }).count(),
		2,
	);
	assert.equal((await page.request.get(original.url)).status(), 404);
	await page.getByRole("button", { name: "Duyệt phiên bản" }).click();
	for (const ch of ["Channel A", "Channel B"])
		await page.getByLabel(ch, { exact: true }).check();
	await page.getByLabel("Thời gian theo múi giờ máy").fill("2035-05-01T10:00");
	await page.getByRole("button", { name: "Lên lịch", exact: true }).click();
	await page.getByText("Đã lưu lịch.", { exact: true }).waitFor();
	const revised = await build(/Bản hai/);
	assert.notEqual(revised.hash, original.hash);
	const guest = await browser.newContext();
	assert.equal((await guest.request.get(revised.url)).status(), 401);
	await guest.close();
	console.log(
		"PASS browser: two channels, FFmpeg/ffprobe, MP4 + caption, stale and anonymous access denied, revised video hash differs",
	);
} finally {
	await browser?.close();
	await db.$transaction([
		db.plannedSlot.deleteMany({ where: w }),
		db.plannedRevision.deleteMany({ where: w }),
		db.plannedItem.deleteMany({ where: w }),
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
