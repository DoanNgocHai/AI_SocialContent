import { readFileSync } from "node:fs";
import { skySources, paired } from "./editorial-evidence.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { database, passwordHash } from "@ns/database";
import Redis from "ioredis";
import { tick } from "../../scripts/editorial-worker.mjs";
import { editorialHostKey, editorialJobKey } from "@ns/contracts";
import { editorialFixture, reviewedScenes } from "./editorial-fixture.mjs";
const { REDIS_URL, SESSION_SECRET } = process.env;
assert.equal(new URL(REDIS_URL).port, "56357");
assert.equal(new URL(REDIS_URL).hostname, "127.0.0.1");
const redis = new Redis(REDIS_URL);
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
	const errors = [];
	page.on("pageerror", (e) => errors.push(e.message));
	await page.goto(`${process.env.APP_BASE_URL}/workspaces`);
	await page.getByLabel("Email").fill(email);
	await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
	await page.getByRole("button", { name: "Đăng nhập" }).click();
	await page.getByLabel("Chọn workspace").selectOption({ label: ws.name });

	const home = `${APP_BASE_URL}/workspaces/${ws.id}/studio`;
	const button = (name) => page.getByRole("button", { name, exact: true });
	await redis.set(editorialHostKey(ws.id), "1", "EX", 100);
	await page.goto(home);
	await page.getByLabel("Phong cách", { exact: true }).selectOption("0");
	await page.getByLabel("Nội dung video").fill("Vì sao bầu trời có màu xanh?");
	await button("Tạo phân cảnh →").click();
	await page.getByText(/AI tìm nguồn/).waitFor();
	const send = button("Viết kịch bản và chia cảnh");
	page.once("dialog", (d) => d.dismiss());
	await send.click();
	assert.equal(await db.studioRun.count({ where: w }), 0);
	page.once("dialog", (d) => d.accept());
	await send.click();
	await button("Dừng sau lượt này").waitFor();
	await tick({
		db,
		redis,
		workspaceId: ws.id,
		secret: SESSION_SECRET,
		quota: async () => true,
		search: async () => [],
		ask: assert.fail,
	});
	await page.getByText(/Chưa tìm được nguồn phù hợp/).waitFor();
	await page.reload();
	await page.getByText(/Chưa tìm được nguồn phù hợp/).waitFor();
	page.once("dialog", (d) => d.accept());
	await send.click();
	await button("Dừng sau lượt này").waitFor();
	await button("Dừng sau lượt này").click();
	await page.getByText(/Đã tạm dừng/).waitFor();
	await page.reload();
	await button("Tiếp tục").waitFor();
	page.once("dialog", (d) => d.accept());
	await button("Tiếp tục").click();
	await page.getByText(/Đang chờ xử lý/).waitFor();
	await tick({
		db,
		redis,
		workspaceId: ws.id,
		secret: SESSION_SECRET,
		quota: async () => "CODEX_SHORT",
		ask: assert.fail,
		search: assert.fail,
	});
	await page.getByText(/Codex còn tối đa 5% hạn mức ngắn hạn/).waitFor();
	await page.reload();
	await page.getByText(/Codex còn tối đa 5% hạn mức ngắn hạn/).waitFor();
	page.once("dialog", (d) => d.accept());
	await button("Tiếp tục").click();
	await page.getByText(/Đang chờ xử lý/).waitFor();
	const draft = process.argv.includes("--draft");
	const heading = draft
		? "Bản nháp · Cần kiểm tra kết luận"
		: "Nguồn đã đối chiếu";
	const directed = process.argv.includes("--directed");
	const direction = directed
		? JSON.parse(readFileSync("specs/fixtures/shot-plan.json", "utf8"))
		: undefined;
	const quote = "Ánh sáng xanh bị tán xạ nhiều hơn ánh sáng đỏ.";
	let calls = 0;
	const worker = {
		workspaceId: ws.id,
		db,
		redis,
		secret: SESSION_SECRET,
		quota: async () => true,
		search: async () => skySources(quote),
		ask: async (provider, p) => {
			calls++;
			if (directed && provider === "agy") {
				assert.deepEqual(p.direction, direction);
				assert.equal(p.frames.length, 6);
			}
			if (provider === "agy")
				return {
					digest: p.digest,
					flow: reviewedScenes(p),
					answer: "Tán xạ ánh sáng xanh.",
					facts: draft ? "INSUFFICIENT" : "SUPPORTED",
					comparison: draft ? "UNCLEAR" : "AGREE",
					evidence: draft ? [] : paired(p, quote),
					scores: [9, 8, 7],
					issues: [],
				};
			return editorialFixture({
				direction,
				shots: Array.from({ length: 6 }, (_, i) => ({
					chapter: "Bầu trời",
					scene: `Bối cảnh ${Math.floor(i / 2)}`,
					narration:
						directed && i === 0
							? "Trên sân thượng Mai nhẹ nhàng nâng chiếc bát kim loại lên trước mặt, rồi cô nhìn thấy cả một khoảng trời xanh trong mặt nước."
							: `Lời kể số ${i}`,
					visual: `Blue sky ${i}`,
					motion: "Slow pan",
				})),
			});
		},
	};
	const reopen = process.argv.includes("--reopen");
	const projectUrl = page.url();
	if (reopen) await page.goto("about:blank");
	for (let i = 0; i < 3; i++) assert.ok(await tick(worker));
	if (reopen) {
		await page.goto(projectUrl);
		await button(draft ? "Nhận bản nháp" : "Nhận kịch bản").click();
		assert.equal(calls, 2);
	}
	const row = await db.studioRun.findFirstOrThrow({
		where: { ...w, state: draft ? "DRAFT" : "SUCCEEDED" },
	});
	assert.equal(row.state, draft ? "DRAFT" : "SUCCEEDED");
	await page.getByText(heading).click();
	await page.getByRole("link", { name: "Bầu trời", exact: true }).waitFor();
	await page
		.getByRole("link", { name: "Rayleigh scattering", exact: true })
		.waitFor();
	await button("Theo từng cảnh").waitFor();
	for (const width of [390, 820, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		for (const theme of ["light", "dark"]) {
			await page.evaluate((t) => {
				document.documentElement.dataset.theme = t;
			}, theme);
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
			);
		}
	}
	await page.reload();
	await page
		.getByText(directed ? /3 cảnh · 7 khung hình/ : /3 cảnh · 6 khung hình/)
		.waitFor();
	if (directed) {
		const latest = await db.boardRevision.findFirstOrThrow({
			where: w,
			orderBy: { revision: "desc" },
		});
		const { shots, series } = latest.content.sequence;
		assert.equal(shots.length, 7);
		assert.equal(series.characters[0].name, "Mai");
		assert.equal(shots[1].characters[0], series.characters[0].id);
		assert.equal(shots[1].location, direction.lines[0].location);
		assert.match(shots[1].narration, /^rồi cô nhìn/);
		assert.deepEqual(shots[2].characters, []);
		console.log(
			"PASS V01/V02 6 lines to 7 frames, cast and location retained after reload",
		);
	}
	await page.getByText(heading).click();
	await page
		.getByRole("link", { name: "Rayleigh scattering", exact: true })
		.waitFor();
	await page.getByRole("link", { name: "Bầu trời", exact: true }).waitFor();
	if (draft) {
		assert.equal(await page.getByText("Nguồn đã đối chiếu").count(), 0);
		await page.getByText("Tài liệu tham khảo").waitFor();
		await page.getByText(/Câu cần xem lại trong bản gốc/).waitFor();
		const latest = await db.boardRevision.findFirstOrThrow({
			where: w,
			orderBy: { revision: "desc" },
		});
		assert.equal(latest.content.sequence.draftReview.reason, "NO_SUPPORT");
		assert.equal(await button("Nhận bản nháp").count(), 0);
		console.log("PASS unverified draft and sources retained after reload");
	}
	assert.equal(await button("Nhận kịch bản").count(), 0);
	assert.equal(await db.studioRun.count({ where: w }), 2);
	assert.equal(
		await db.studioRun.count({ where: { ...w, state: "INSUFFICIENT" } }),
		1,
	);
	assert.equal(calls, 2);
	assert.deepEqual(errors, []);
	console.log(
		"PASS Studio editorial source failure, retry same topic, consent, pause, reload, independent checks, links, save, 3 widths and 2 themes",
	);
} finally {
	await browser?.close();
	const keys = [editorialHostKey(ws.id)];
	for (const row of await db.studioRun.findMany({ where: w })) {
		const key = editorialJobKey(ws.id, row.actorId, row.runId);
		keys.push(
			key,
			`${key}:pause`,
			editorialJobKey(ws.id, row.actorId, row.itemId) +
				":revision:" +
				row.version +
				":" +
				row.route.boardRevision,
		);
	}
	await redis.del(...keys);
	redis.disconnect();
	await db.$transaction([
		db.preparedVideo.deleteMany({ where: w }),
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
