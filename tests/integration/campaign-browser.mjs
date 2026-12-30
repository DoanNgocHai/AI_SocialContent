import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";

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
let browser, user, colleague;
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
	const go = async (name) => {
		if (await page.locator(".studio-brand").isVisible())
			await page.locator(".studio-brand").click();
		await nav.getByRole("link", { name, exact: true }).click();
	};
	const click = async (name) =>
		page.getByRole("button", { name, exact: true }).click();
	const wait = async (text) =>
		page.getByText(text, { exact: true }).first().waitFor();
	page.setDefaultTimeout(9000);
	await go("Kênh đa nền tảng");
	await click("Chọn tất cả");
	await click("Tạm dừng (3)");
	await wait("Đã cập nhật kênh.");
	await click("Chọn tất cả");
	await click("Kích hoạt (3)");
	await page.getByText("Hoạt động", { exact: true }).first().waitFor();
	await go("Chiến dịch");
	await page.getByLabel("Chủ đề chiến dịch").fill("Bếp Việt");
	await page.getByLabel("Ngày bắt đầu").fill("2035-04-01");
	for (const name of ["facebook", "tiktok", "youtube"])
		await page.getByRole("checkbox", { name: new RegExp(name) }).check();
	await page
		.getByLabel("Nội dung hàng loạt")
		.fill(
			Array.from({ length: 30 }, (_, i) => `Thực đơn ngày ${i + 1}`).join("\n"),
		);
	await click("Xem trước");
	await page.getByLabel("Nội dung ngày 30", { exact: true }).fill("Phở Hà Nội");
	await click("Lưu chiến dịch");
	await wait("Đã lưu chiến dịch.");
	await page.getByLabel("Nội dung ngày 1", { exact: true }).fill("Bún bò");
	await click("Lưu bản sửa");
	await wait("Đã lưu bản sửa.");
	await click("Duyệt toàn bộ");
	await wait("Đã duyệt nội dung.");
	await click("Lên lịch toàn bộ");
	await wait("Đã cập nhật lịch.");
	await go("Lịch phân phối");
	await page.getByLabel("Ngày xem").fill("2035-04-01");
	await wait("90 lượt phân phối · GMT+7");
	await page.getByLabel("Khoảng lịch").selectOption("day");
	await wait("3 lượt phân phối · GMT+7");
	await page.getByLabel("Ngày xem").fill("2035-04-09");
	await page.getByLabel("Khoảng lịch").selectOption("week");
	await wait("21 lượt phân phối · GMT+7");
	await go("Tổng quan");
	await page.waitForURL("**/overview");
	await page.reload();
	await page.locator(".metrics").waitFor();
	assert.deepEqual(await page.locator(".metrics strong").allTextContents(), [
		"3",
		"1",
		"30",
		"90",
	]);
	await go("Sơ đồ kênh");
	await page.locator(".tiles").waitFor();
	assert.equal(await page.locator(".tiles .network").count(), 3);
	await go("Chờ duyệt");
	await wait("0 nội dung chờ duyệt");
	await go("Video Studio");
	await page.waitForURL("**/studio");
	await page
		.getByRole("link", { name: /Mở dự án Bếp Việt/ })
		.first()
		.click();
	await click("Dựng video");
	await click("Quay lại video chữ");
	await page.locator(".portrait").waitFor();
	await wait("Chưa có video trong thư viện.");
	await page.keyboard.press("Control+k");
	await page.locator("dialog input").fill("Bếp Việt · Ngày 30");
	await page.locator("dialog nav a").first().click();
	await page.waitForURL("**/planner?item=*");
	await page.waitForFunction(
		() => document.querySelector("textarea")?.value === "Phở Hà Nội",
	);
	await go("Tổng quan");
	await page.locator(".metrics").waitFor();
	for (const width of [390, 820, 1440])
		for (const colorScheme of ["light", "dark"]) {
			await page.setViewportSize({ width, height: 870 });
			await page.emulateMedia({ colorScheme });
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
			);
		}
	const items = await db.plannedItem.findMany({
		where: w,
		orderBy: { position: "asc" },
	});
	assert.equal(items[0].version, 2);
	const campaign = await db.campaign.findFirstOrThrow({ where: w });
	const posts = items.map((i) => ({ itemId: i.id, version: i.version }));
	async function batch(command, expected) {
		const response = await page.request.post(
			`${API_BASE_URL}/api/v1/workspaces/${ws.id}/planner/batch`,
			{ headers: { Origin: APP_BASE_URL, "X-NextSocial": "1" }, data: command },
		);
		assert.equal(response.status(), expected);
	}
	await batch({ action: "plan", id: campaign.id, posts }, 200);
	await batch(
		{
			action: "approve",
			id: campaign.id,
			posts: posts.map((p) => ({ ...p, version: 1 })),
		},
		409,
	);
	assert.equal(await db.plannedSlot.count({ where: w }), 90);
	await batch(
		{
			action: "channels",
			channelIds: [items[0].channelId, "missing"],
			status: "PAUSED",
		},
		404,
	);
	assert.equal(
		await db.channel.count({ where: { ...w, status: "ACTIVE" } }),
		3,
	);
	await go("Trung tâm đăng bài");
	const row = page.locator(".delivery").first();
	await row.locator("summary").click();
	await row.getByRole("button", { name: "Ghi lỗi" }).click();
	await row.getByLabel("Lỗi khi đăng").fill("Chưa tải được tệp");
	await click("Lưu lỗi");
	await wait("Đã ghi lỗi.");
	await row.getByText("Chưa tải được tệp", { exact: true }).waitFor();
	await row.getByRole("button", { name: "Đổi giờ" }).click();
	await row.getByLabel("Giờ mới").fill("2035-04-01T17:30");
	await click("Lưu giờ mới");
	await wait("Đã đổi giờ.");
	await row
		.getByText("Chưa tải được tệp", { exact: true })
		.waitFor({ state: "hidden" });
	const moved = await db.plannedSlot.findFirstOrThrow({
		where: { ...w, originalAt: { not: null } },
	});
	assert.equal(moved.at.toISOString(), "2035-04-01T10:30:00.000Z");
	const ref = {
		slotId: moved.slotId,
		version: moved.version,
		at: moved.at.toISOString(),
	};
	await batch(
		{ ...ref, action: "move", nextAt: "2035-04-02T11:30:00.000Z" },
		409,
	);
	await batch(
		{ ...ref, action: "confirm", at: moved.originalAt.toISOString() },
		409,
	);
	await batch({ action: "plan", id: campaign.id, posts }, 200);
	assert.equal(await db.plannedSlot.count({ where: w }), 90);
	await row.getByRole("button", { name: "Đã đăng thủ công" }).click();
	await click("Xác nhận đã đăng");
	await wait("Đã ghi nhận đăng thủ công.");
	await batch({ ...ref, action: "confirm" }, 200);
	await batch(
		{ ...ref, action: "move", nextAt: "2035-05-01T10:30:00.000Z" },
		409,
	);
	assert.equal(
		await db.auditEvent.count({
			where: { ...w, resourceId: moved.slotId, action: "campaign.confirm" },
		}),
		1,
	);
	await page.reload();
	await wait("Đã xác nhận (1)");
	const targets = await db.plannedSlot.findMany({
		where: { ...w, itemId: items[1].id },
	});
	assert.equal(targets.length, 3);
	assert.ok(targets.every((s) => s.scheduledBy));
	const at = new Date("2020-01-01T00:00:00Z");
	await db.$transaction(
		targets.map(({ slotId }, i) =>
			db.plannedSlot.update({
				where: { slotId },
				data: {
					at,
					...[
						{ lease: "abandoned", nextAttemptAt: new Date(0), attempts: 1 },
						{ scheduledBy: randomUUID() },
						{ scheduledBy: null },
					][i],
				},
			}),
		),
	);
	async function ready(n) {
		for (let i = 0; i < 90; i++) {
			const rows = await db.plannedSlot.findMany({
				where: { ...w, preparedAt: { not: null } },
			});
			if (
				rows.length === n &&
				(n !== 1 ||
					(await db.plannedSlot.count({
						where: { ...w, preparationError: "CHECK_ACCESS" },
					})) === 1)
			) {
				assert.ok(rows.every((s) => !s.lease));
				assert.equal(rows.filter((s) => s.confirmedAt).length, n === 6 ? 3 : 0);
				return;
			}
			await new Promise((resolve) => setTimeout(resolve, 500));
		}
		assert.fail(`Scheduled preparation timeout ${n}`);
	}
	await ready(1);
	await page.reload();
	const failed = page
		.locator(".delivery")
		.filter({ hasText: "Lỗi chuẩn bị tệp" });
	await failed.locator("summary").click();
	await failed.getByRole("button", { name: "Thử lại" }).click();
	await wait("Đã bật chuẩn bị tệp.");
	const legacy = {
		action: "prepare",
		slotId: targets[2].slotId,
		version: targets[2].version,
		at: at.toISOString(),
	};
	await batch(legacy, 200);
	await batch(legacy, 200);
	await ready(3);
	assert.equal(await db.preparedVideo.count({ where: w }), 1);
	const prepared = page
		.locator(".delivery")
		.filter({ hasText: "Tệp sẵn sàng" });
	await prepared.nth(2).locator("summary").waitFor();
	const url = await prepared
		.first()
		.locator('a[href$="/video"]')
		.getAttribute("href");
	const video = await page.request.get(url);
	assert.equal(video.status(), 200);
	assert.equal((await video.body()).toString("ascii", 4, 8), "ftyp");
	const caption = await page.request.get(url.replace(/video$/, "caption"));
	assert.equal(caption.status(), 200);
	const revision = await db.plannedRevision.findFirstOrThrow({
		where: { ...w, itemId: items[1].id, version: items[1].version },
	});
	assert.equal(await caption.text(), `${revision.title}\n\n${revision.text}\n`);
	const libraryUrl = `${API_BASE_URL}/api/v1/workspaces/${ws.id}/video-exports/library`;
	async function library() {
		const result = await page.request.get(libraryUrl);
		assert.equal(result.status(), 200);
		return result.json();
	}
	const list = await library();
	assert.deepEqual(await library(), list);
	assert.equal(list.scope, "WORKSPACE");
	assert.equal(list.videos.length, 1);
	assert.equal(list.videos[0].bytes, (await video.body()).length);
	assert.equal(list.videos[0].channels.length, 3);
	assert.equal(
		(await page.request.get(libraryUrl.replace(ws.id, randomUUID()))).status(),
		403,
	);
	await go("Video Studio");
	const panel = page.getByRole("region", { name: "Thư viện video" });
	await panel.locator("summary").press("Enter");
	await panel.getByText("Tải MP4").first().waitFor();
	assert.equal(await panel.getByText("Tải MP4").count(), 3);
	await panel.getByLabel("Tìm video").fill("missing-video");
	await wait("Không tìm thấy video phù hợp.");
	await panel.getByLabel("Tìm video").fill("tiktok");
	await panel.locator("summary").waitFor();
	for (const width of [390, 820, 1440])
		for (const colorScheme of ["light", "dark"]) {
			await page.setViewportSize({ width, height: 870 });
			await page.emulateMedia({ colorScheme });
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
			);
		}
	const member = await db.membership.findFirstOrThrow({ where: w });
	await db.membership.updateMany({ where: w, data: { role: "ANALYST" } });
	assert.equal((await page.request.get(url)).status(), 404);
	await batch(legacy, 403);
	await db.membership.updateMany({ where: w, data: { role: "CREATOR" } });
	assert.deepEqual(await library(), { scope: "ACCESSIBLE", videos: [] });
	await db.channelGrant.create({
		data: { ...w, membershipId: member.id, channelId: items[1].channelId },
	});
	assert.equal((await library()).videos[0].channels.length, 1);
	await db.channelGrant.updateMany({
		where: w,
		data: { revokedAt: new Date() },
	});
	assert.deepEqual((await library()).videos, []);
	await db.membership.updateMany({ where: w, data: { role: "OWNER" } });
	for (const target of targets)
		await batch({ ...legacy, action: "confirm", slotId: target.slotId }, 200);
	assert.deepEqual((await library()).videos[0].channels, []);
	await panel.getByLabel("Tìm video").fill("");
	await panel.getByLabel("Trạng thái video").selectOption("stored");
	await click("Làm mới thư viện");
	await panel.locator("summary").filter({ hasText: "Chỉ lưu trữ" }).waitFor();
	assert.equal(await panel.locator("a").count(), 0);
	const pause = { action: "pause", id: campaign.id };
	const due = { ...w, itemId: items[2].id };
	const next = await db.plannedSlot.findMany({ where: due });
	await db.plannedSlot.update({
		where: { slotId: next[0].slotId },
		data: {
			lease: "held",
			attempts: 1,
			nextAttemptAt: new Date(Date.now() + 180000),
		},
	});
	await go("Chiến dịch");
	await click("Tạm dừng chiến dịch");
	await wait("Đã tạm dừng chuẩn bị video.");
	await batch(pause, 200);
	await batch({ ...pause, id: randomUUID() }, 404);
	assert.equal(
		await db.auditEvent.count({ where: { ...w, action: "campaign.pause" } }),
		1,
	);
	assert.equal(
		await db.plannedSlot.count({ where: { ...due, lease: { not: null } } }),
		0,
	);
	await db.plannedSlot.updateMany({
		where: due,
		data: { at: new Date("2021-01-01T00:00:00Z") },
	});
	const failures = await db.plannedSlot.findMany({
		where: {
			...w,
			itemId: { in: [items[3].id, items[4].id] },
			channelId: { in: [next[0].channelId, next[1].channelId] },
		},
	});
	const retry = {
		action: "retry",
		id: campaign.id,
		slotIds: failures.map((s) => s.slotId),
	};
	await db.plannedSlot.updateMany({
		where: { ...w, slotId: { in: retry.slotIds } },
		data: { preparationError: "RENDER_FAILED", attempts: 3 },
	});
	await batch(retry, 409);
	await batch(
		{
			action: "prepare",
			slotId: failures[0].slotId,
			version: failures[0].version,
			at: failures[0].at.toISOString(),
		},
		409,
	);
	await go("Trung tâm đăng bài");
	await wait("Tạm dừng dựng (82)");
	await click("Cần xử lý (4)");
	await page.locator(".delivery summary").first().click();
	await wait(
		"Chiến dịch tạm dừng dựng tự động. Bạn vẫn có thể thao tác thủ công.",
	);
	assert.equal(
		await page.getByRole("button", { name: "Thử lại", exact: true }).count(),
		0,
	);
	await go("Tổng quan");
	await wait("1 tạm dừng dựng");
	await wait("4 lượt có lỗi");
	colleague = await db.user.create({
		data: {
			email: `team-${suffix}@example.test`,
			memberships: { create: { ...w, role: "CREATOR" } },
		},
		include: { memberships: true },
	});
	const membershipId = colleague.memberships[0].id;
	const opUrl = `${API_BASE_URL}/api/v1/workspaces/${ws.id}/planner/operations`;
	const access = async (data) =>
		page.request.post(opUrl, {
			headers: { Origin: APP_BASE_URL, "X-NextSocial": "1" },
			data,
		});
	const op = await page.request.get(opUrl);
	assert.equal(op.status(), 200);
	assert.equal(
		(await page.request.get(opUrl.replace(ws.id, randomUUID()))).status(),
		403,
	);
	const { channels, oauth } = await op.json();
	assert.deepEqual(
		oauth.map((p) => p.provider),
		["facebook", "youtube", "tiktok"],
	);
	assert.ok(
		oauth.every(
			(p) =>
				Object.keys(p).sort().join(",") ===
				"clientIdConfigured,clientSecretConfigured,provider,redirect,scopes",
		),
	);
	const grant = { membershipId, channelId: channels[0].id, action: "grant" };
	assert.equal(
		(await access({ ...grant, membershipId: member.id })).status(),
		409,
	);
	assert.equal(
		(await access({ ...grant, channelId: randomUUID() })).status(),
		404,
	);
	await go("Vận hành");
	await wait("Cần xử lý · 4 lượt");
	const operationsUrl = page.url();
	const sample = { id: "123456789", name: "Bếp Việt" };
	let savedPage = false;
	let expired = false;
	const mockPath = "**/oauth/facebook/{pages,select}";
	await page.route(mockPath, (route) => {
		if (route.request().url().endsWith("/select")) {
			assert.deepEqual(route.request().postDataJSON(), {
				id: sample.id,
				selection: "a".repeat(64),
			});
			savedPage = true;
			return route.fulfill({ json: sample });
		}
		const choosing = !expired && !savedPage;
		return route.fulfill({
			json: {
				enabled: true,
				available: choosing ? [sample] : [],
				linked: savedPage ? [sample] : [],
				selection: choosing ? "a".repeat(64) : null,
			},
		});
	});
	const card = page.getByRole("region", { name: "Facebook Page", exact: true });
	const showResult = (result) =>
		page.goto(`${operationsUrl}?facebook=${result}`);
	await showResult("select");
	await wait("Đã cấp quyền Facebook. Chọn Page để hoàn tất.");
	await card.getByText("Chưa liên kết Page nào").waitFor();
	assert.equal(
		await card.locator("h3").evaluate((el) => el === document.activeElement),
		true,
	);
	for (const width of [390, 820, 1440])
		for (const colorScheme of ["light", "dark"]) {
			await page.setViewportSize({ width, height: 870 });
			await page.emulateMedia({ colorScheme });
			assert.ok(await card.evaluate((el) => el.scrollWidth <= el.clientWidth));
		}
	await page.keyboard.press("Tab");
	assert.equal(
		await page.evaluate(() => document.activeElement.textContent),
		"Liên kết Page",
	);
	await page.keyboard.press("Enter");
	await wait("Đã lưu liên kết với Bếp Việt.");
	await page.waitForURL(operationsUrl);
	await page.reload();
	await wait("Đã lưu liên kết · 1 Page");
	await card.getByText(sample.name, { exact: true }).waitFor();
	assert.equal(await card.locator(".picker").count(), 0);
	expired = true;
	for (const [result, pattern] of [
		["denied", /Đã hủy cấp quyền/],
		["failed", /Không lấy được danh sách/],
		["empty", /Không tìm thấy Page/],
		["no_pages", /Facebook chưa trả về Page nào/],
		["missing_task", /chưa xác nhận quyền tạo nội dung/],
		["incomplete", /chưa trả đủ thông tin/],
		["select", /Phiên chọn đã kết thúc/],
	]) {
		await showResult(result);
		await card.getByText(pattern).waitFor();
		await wait("Đã lưu liên kết · 1 Page");
	}
	await page.unroute(mockPath);
	await page.goto(`${operationsUrl}?tiktok=oauth_profile_auth`);
	await page
		.getByRole("region", { name: "TikTok", exact: true })
		.getByText(/TikTok từ chối quyền đọc hồ sơ/)
		.waitFor();
	console.log("PASS TikTok profile permission feedback");
	await page.goto(operationsUrl);
	await wait("Cần xử lý · 4 lượt");
	console.log(
		"PASS Facebook UI with mock responses, keyboard, refresh, errors and six layouts",
	);
	await page
		.getByLabel("Thành viên", { exact: true })
		.selectOption(membershipId);
	await page
		.getByRole("button", { name: "Cấp quyền", exact: true })
		.first()
		.click();
	await wait("Đã cấp quyền kênh.");
	await wait("access.grant");
	assert.deepEqual(await (await access(grant)).json(), { affected: 0 });
	await click("Thu hồi");
	await wait("Đã thu hồi quyền kênh.");
	await wait("access.revoke");
	assert.equal(
		await db.channelGrant.count({
			where: { ...w, membershipId, revokedAt: null },
		}),
		0,
	);
	await page.getByLabel("Tìm nhật ký").fill("access.");
	assert.equal(
		await page
			.getByRole("region", { name: "Nhật ký hoạt động" })
			.locator("strong")
			.count(),
		2,
	);
	await page
		.locator("summary")
		.filter({ hasText: /^Facebook ·/i })
		.click();
	await page
		.getByText(/Chưa gắn kết nối/)
		.first()
		.waitFor({ state: "attached" });
	await page.getByText("Facebook OAuth", { exact: true }).click();
	await wait("pages_manage_posts");
	await click("Kiểm tra callback local");
	await wait("Callback Facebook đã nhận từ chối và đóng yêu cầu.");
	const startFlow = () =>
		page.request.post(
			`${API_BASE_URL}/api/v1/workspaces/${ws.id}/oauth/facebook/start`,
			{ headers: { Origin: APP_BASE_URL, "X-NextSocial": "1" } },
		);
	const Redis = createRequire(
		new URL("../../apps/api/package.json", import.meta.url),
	)("ioredis");
	const { REDIS_URL } = process.env;
	assert.ok(["localhost", "127.0.0.1"].includes(new URL(REDIS_URL).hostname));
	const redis = new Redis(REDIS_URL);
	try {
		const expired = await startFlow();
		const token = (await expired.json()).state;
		const binding = expired.headers()["set-cookie"].split(";")[0].split("=")[1];
		const key =
			"oauth:facebook:" +
			createHash("sha256")
				.update(token + binding)
				.digest("hex");
		const ttl = await redis.ttl(key);
		assert.ok(ttl > 590 && ttl <= 600);
		await redis.pexpire(key, 1);
		await new Promise((r) => setTimeout(r, 30));
		assert.equal(
			(
				await page.request.get(
					`${API_BASE_URL}/api/v1/oauth/facebook/callback?state=${token}&error=access_denied`,
				)
			).status(),
			403,
		);
	} finally {
		await redis.quit();
	}
	const cb = `${API_BASE_URL}/api/v1/oauth/facebook/callback`;
	const flow = await startFlow();
	assert.equal(flow.status(), 200);
	const { state } = await flow.json();
	const cookie = flow.headers()["set-cookie"].split(";")[0];
	const callback = `${cb}?state=${state}&code=local-test-code`;
	assert.equal(
		(
			await page.request.get(callback, {
				headers: { Cookie: "ns_facebook_flow=invalid" },
			})
		).status(),
		403,
	);
	assert.deepEqual(await (await page.request.get(callback)).json(), {
		status: "CODE_RECEIVED",
	});
	assert.equal(
		(
			await page.request.get(callback, { headers: { Cookie: cookie } })
		).status(),
		403,
	);
	const revoked = await (await startFlow()).json();
	await db.membership.updateMany({
		where: { ...w, id: member.id },
		data: { role: "ANALYST" },
	});
	assert.equal(
		(
			await page.request.get(`${cb}?state=${revoked.state}&code=fixture`)
		).status(),
		403,
	);
	assert.equal((await startFlow()).status(), 403);
	await db.membership.updateMany({
		where: { ...w, id: member.id },
		data: { role: "OWNER" },
	});
	await page.getByText("YouTube OAuth", { exact: true }).click();
	await wait("https://www.googleapis.com/auth/youtube.upload");
	await page.getByText("TikTok OAuth", { exact: true }).click();
	await wait("video.publish");
	for (const width of [390, 820, 1440])
		for (const colorScheme of ["light", "dark"]) {
			await page.setViewportSize({ width, height: 870 });
			await page.emulateMedia({ colorScheme });
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
			);
		}
	await go("Chiến dịch");
	await page.waitForURL("**/campaigns");
	console.log("PASS slot pause, alerts, grants, audit and local configuration");
	await page.reload();
	await wait("Tiếp tục chiến dịch");
	assert.ok(
		await page
			.getByRole("button", { name: "Thử lại lỗi dựng (4)" })
			.isDisabled(),
	);
	await new Promise((resolve) => setTimeout(resolve, 6000));
	assert.equal(
		await db.plannedSlot.count({ where: { ...due, attempts: 0 } }),
		3,
	);
	await click("Tiếp tục chiến dịch");
	await wait("Đã tiếp tục chuẩn bị video.");
	await page.getByLabel("Kênh theo dõi").selectOption(next[0].channelId);
	await click("Thử lại lỗi dựng (2)");
	await wait("Đã đưa 2 lượt vào hàng đợi.");
	assert.equal(
		await db.plannedSlot.count({
			where: {
				...w,
				preparationError: "RENDER_FAILED",
				channelId: next[1].channelId,
			},
		}),
		2,
	);
	await page.getByLabel("Kênh theo dõi").selectOption("");
	await click("Thử lại lỗi dựng (2)");
	await wait("Thử lại lỗi dựng (0)");
	await batch(retry, 200);
	assert.equal(
		await db.auditEvent.count({ where: { ...w, action: "campaign.retry" } }),
		4,
	);
	await ready(6);
	await page
		.getByText(/90 lượt · 3 sẵn sàng · 4 đã xác nhận/)
		.waitFor({ timeout: 16000 });
	console.log(
		"PASS pause/resume, progress, channel retry, idempotency, lease cancellation",
	);
	await db.membership.updateMany({ where: w, data: { role: "ANALYST" } });
	assert.equal((await page.request.get(libraryUrl)).status(), 403);
	console.log(
		"PASS video library, bytes, filters, access, storage and six layouts",
	);
	assert.equal((await page.request.get(url)).status(), 404);
	await batch(legacy, 403);
	console.log(
		"PASS scheduler lease recovery, access, retry, opt-in, shared MP4, caption and refresh",
	);
	await batch({ ...ref, action: "confirm" }, 403);
	assert.equal((await page.request.get(opUrl)).status(), 403);
	assert.equal((await access(grant)).status(), 403);
	await batch(pause, 403);
	await batch(retry, 403);
	await batch({ action: "plan", id: campaign.id, posts }, 403);
	console.log(
		"PASS campaign 30 x 3, edits, replay, access, rollback, calendar and dashboard 6 viewports/themes",
	);
} finally {
	await browser?.close();
	await db.$transaction([
		db.channelGrant.deleteMany({ where: w }),
		db.plannedSlot.deleteMany({ where: w }),
		db.plannedRevision.deleteMany({ where: w }),
		db.plannedItem.deleteMany({ where: w }),
		db.campaign.deleteMany({ where: w }),
		db.channel.deleteMany({ where: w }),
		db.auditEvent.deleteMany({ where: w }),
		db.membership.deleteMany({ where: w }),
		db.workspace.delete({ where: { id: ws.id } }),
	]);
	if (colleague) await db.user.delete({ where: { id: colleague.id } });
	if (user) {
		await db.loginSession.deleteMany({ where: { userId: user.id } });
		await db.user.delete({ where: { id: user.id } });
	}
	await db.$disconnect();
}
