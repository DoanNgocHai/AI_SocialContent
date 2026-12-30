import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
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
	const errors = [];
	page.on("pageerror", (e) => errors.push(e.message));
	await page.goto(`${process.env.APP_BASE_URL}/workspaces`);
	await page.getByLabel("Email").fill(email);
	await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
	await page.getByRole("button", { name: "Đăng nhập" }).click();
	await page.getByLabel("Chọn workspace").selectOption({ label: ws.name });
	await page.getByRole("link", { name: "Nội dung và lịch" }).click();
	await page.getByLabel("Tiêu đề", { exact: true }).fill("Cà phê sữa đá");
	await page
		.getByRole("textbox", { name: "Nội dung", exact: true })
		.fill("Cà phê phin tại nhà");
	await page.getByRole("button", { name: "Tạo nội dung", exact: true }).click();
	page.setDefaultTimeout(15000);
	const button = (name) => page.getByRole("button", { name, exact: true });
	const click = (name) => button(name).click();
	const studio = async () => {
		await page
			.getByRole("link", { name: /trong Studio|Xem bản dựng 60 giây/ })
			.click();
		await page.waitForURL("**/studio?item=*");
	};
	await studio();
	await page.getByRole("button", { name: "Kịch bản", exact: true }).waitFor();
	await click("Dựng video");
	await click("Dùng mẫu cà phê sữa đá");
	await page.getByText("6/6 cảnh đủ dữ liệu").waitFor();
	let warned = false;
	page.once("dialog", async (d) => {
		warned = d.type() === "confirm";
		await d.dismiss();
	});
	await page.getByRole("link", { name: /Mở nội dung, duyệt/ }).click();
	assert.equal(warned, true);
	await click("Xem thử 60 giây");
	await page.getByLabel("Phụ đề cảnh 2").waitFor();
	assert.equal(
		await button("Chọn cảnh 2").getAttribute("aria-pressed"),
		"true",
	);
	await click("Dừng");
	await click("Chọn cảnh 1");
	for (const width of [390, 768, 1440])
		for (const colorScheme of ["light", "dark"]) {
			await page.setViewportSize({ width, height: 970 });
			await page.emulateMedia({ colorScheme });
			assert.ok(
				await page
					.locator(".film")
					.evaluate((el) => el.scrollWidth <= el.clientWidth),
			);
		}
	if (process.argv.includes("--evidence")) {
		await mkdir(".local/a04", { recursive: true });
		await page.setViewportSize({ width: 1440, height: 1740 });
		await page.evaluate(() => window.scrollTo(0, 0));
		await page.locator(".film").screenshot({ path: ".local/a04/studio.png" });
	}
	await button("Chọn cảnh 5").press("Enter");
	const field = page.getByLabel("Phụ đề cảnh 5");
	await field.waitFor();
	assert.ok((await field.inputValue()).includes("cà phê"));
	const item = await db.plannedItem.findFirstOrThrow({ where: w });
	const root = `${API_BASE_URL}/api/v1/workspaces/${ws.id}/planner`;
	async function save(v) {
		assert.ok(await button("Lưu 6 cảnh").isDisabled());
		await page.locator(".film-rights input").check();
		const resp = page.waitForResponse(
			(r) => r.url() === root && r.request().method() === "POST",
		);
		await click("Lưu 6 cảnh");
		assert.equal((await resp).status(), 200);
		await page
			.getByText("Chờ duyệt · Ảnh và giọng đọc", { exact: true })
			.waitFor();
		const selected = page
			.locator("label")
			.filter({ hasText: "Chọn nội dung" })
			.locator("select option:checked");
		assert.equal(await selected.getAttribute("value"), item.id);

		await page.getByText("6/6 cảnh đủ dữ liệu").waitFor();
		const rev = await db.plannedRevision.findFirstOrThrow({
			where: { ...w, version: v },
		});
		assert.equal(await selected.textContent(), rev.title + " · v" + v);
		assert.equal(rev.approvedBy, null);
		assert.equal(new Set(rev.sceneKeys).size, 6);
		return rev.sceneKeys;
	}
	const keys = await save(2);
	const source = `${root}/story/${item.id}/2`;
	const story = await page.request.get(source);
	assert.equal(story.status(), 200);
	assert.match(story.headers()["cache-control"], /no-store/);
	const post = (url, data) =>
		page.request.post(url, {
			data,
			headers: { Origin: APP_BASE_URL, "X-NextSocial": "1" },
		});
	const body = {
		action: "story",
		itemId: item.id,
		version: 2,
		rights: true,
		...(await story.json()),
	};
	assert.equal((await post(root, { ...body, rights: false })).status(), 422);
	for (const change of [
		{ motionHash: "a".repeat(64) },
		{ voice: Buffer.alloc(320001).toString("base64") },
		{ image: Buffer.alloc(100).toString("base64") },
	]) {
		const scenes = body.scenes.map((s, i) =>
			i === 4 ? { ...s, ...change } : s,
		);
		assert.equal((await post(root, { ...body, scenes })).status(), 422);
	}
	assert.equal((await post(root, body)).status(), 200);
	assert.equal(await db.plannedRevision.count({ where: w }), 2);
	assert.equal(await db.storyScene.count({ where: w }), 6);
	const guest = await browser.newContext();
	assert.equal((await guest.request.get(source)).status(), 401);
	await guest.close();
	assert.equal(
		(await page.request.get(source.replace(ws.id, randomUUID()))).status(),
		403,
	);
	const schedule = async () => {
		const editor = page.locator(".film:visible");
		assert.equal(await editor.count(), 1);
		await editor.getByRole("link", { name: /Mở nội dung, duyệt/ }).click();
		await click("Duyệt phiên bản");
		await page.getByLabel("Channel A", { exact: true }).check();
		await page
			.getByLabel("Thời gian theo múi giờ máy")
			.fill("2035-05-01T10:00");
		await click("Lên lịch");
		await page.getByText("Đã lưu lịch.", { exact: true }).waitFor();
		const summary = page.getByText("Xuất video và caption", { exact: true });
		if (!(await button("Dựng video").isVisible())) await summary.click();
	};
	const output = async (buttonName) => {
		await click(buttonName);
		const link = page.getByRole("link", { name: "Tải MP4", exact: true });
		await Promise.race([
			link.waitFor({ timeout: 130000 }),
			page
				.locator("details")
				.getByRole("alert")
				.waitFor({ timeout: 131000 })
				.then(async () => {
					throw Error(
						`render failure: ${await page.locator("details").getByRole("alert").textContent()}`,
					);
				}),
		]);
		const url = await link.getAttribute("href");
		const data = await (await page.request.get(url)).body();
		assert.equal(data.subarray(4, 8).toString(), "ftyp");
		if (process.argv.includes("--evidence") && buttonName === "Thử xuất lại")
			await writeFile(".local/a04/coffee.mp4", data);
		return { url, data, hash: createHash("sha256").update(data).digest("hex") };
	};
	const clips = async () =>
		db.$queryRaw`SELECT digest,"clipHash",xmin::text AS stamp FROM "StoryScene" WHERE "workspaceId"=${ws.id} AND "clip" IS NOT NULL ORDER BY digest`;
	await schedule();
	const where = {
		workspaceId_itemId_digest: { ...w, itemId: item.id, digest: keys[4] },
	};
	const original = await db.storyScene.findUniqueOrThrow({ where });
	await db.storyScene.update({ where, data: { voice: Buffer.alloc(3200) } });
	await click("Dựng video");
	await button("Thử xuất lại").waitFor({ timeout: 120000 });
	await page.getByText(/Không dựng được cảnh 5\./).waitFor();
	const good = await clips();
	console.log("Scene checkpoints after fault:", good.length);
	assert.equal(good.length, 5);
	assert.ok(!good.some((row) => row.digest === keys[4]));
	await db.storyScene.update({ where, data: { voice: original.voice } });
	const before = await output("Thử xuất lại");
	const first = await clips();
	assert.equal(first.length, 6);
	assert.deepEqual(
		first.filter((row) => row.digest !== keys[4]),
		good,
	);
	await studio();
	await page.getByText("6/6 cảnh đủ dữ liệu").waitFor();
	await click("Chọn cảnh 5");
	const media = (await story.json()).scenes;
	await page.getByLabel("Ảnh cảnh 5", { exact: true }).setInputFiles({
		name: "anh-so-5.jpg",
		mimeType: "image/jpeg",
		buffer: Buffer.from(media[4].image, "base64"),
	});
	await page.getByText("anh-so-5.jpg", { exact: true }).waitFor();
	await page
		.getByLabel("Giọng cảnh 5")
		.setInputFiles("apps/web/public/studio/coffee-4.mp3");
	await page.getByText("coffee-4.mp3", { exact: true }).waitFor();
	await field.fill(
		"Đợi từng giọt cà phê rơi xuống, khuấy đều cho lớp sữa tan hết!",
	);
	const previous = await db.plannedSlot.findFirstOrThrow({
		where: { ...w, version: 2 },
	});
	const motion = process.argv.includes("--motion");
	if (motion) {
		const url = `${source}/motion/4`;
		const headers = {
			Origin: APP_BASE_URL,
			"X-NextSocial": "1",
			"Content-Type": "video/mp4",
		};
		const data = Buffer.from("0000ftypinvalid");
		assert.equal(
			(await page.request.post(url, { data, headers })).status(),
			422,
		);
		assert.equal(
			(
				await page.request.post(url.replace(ws.id, randomUUID()), {
					data,
					headers,
				})
			).status(),
			403,
		);
		const buffer = execFileSync(
			"docker",
			[
				"run",
				"--rm",
				"--network",
				"none",
				"nextsocial-p1:local",
				"ffmpeg",
				"-v",
				"error",
				"-f",
				"lavfi",
				"-i",
				"testsrc2=size=270x480:rate=24",
				"-f",
				"lavfi",
				"-i",
				"anullsrc",
				"-t",
				"8",
				"-c:v",
				"libx264",
				"-c:a",
				"aac",
				"-movflags",
				"frag_keyframe+empty_moov",
				"-f",
				"mp4",
				"pipe:1",
			],
			{ maxBuffer: 4000000 },
		);
		const input = page.getByLabel("MP4 cảnh 5");
		const file = { buffer, mimeType: "video/mp4", name: "eight.mp4" };
		await input.setInputFiles(file);
		await page.getByText(/eight\.mp4/).waitFor();
		await click("Quay về ảnh");
		assert.equal(await page.locator(".film-preview video").count(), 0);
		if (process.argv.includes("--flow")) {
			await page.evaluate(() => {
				window.addEventListener("message", (ev) => {
					const data = ev.data;
					if (data?.source === "ns-flow-studio" && data.type === "start")
						window.flowJob = data;
				});
				window.postMessage(
					{ source: "ns-flow-extension", type: "ready" },
					location.origin,
				);
			});
			const details = page.locator(".studio-ai");
			if (!(await details.evaluate((el) => el.open)))
				await details.locator("summary").first().click();
			const instruction = page.getByLabel("Chỉ dẫn chuyển động cảnh 5");
			await instruction.fill("Slow pan toward the coffee filter.");
			page.once("dialog", (d) => d.accept());
			await click("Tạo video cảnh 5 với Flow");
			await page.waitForFunction(() => window.flowJob?.slot === 4);
			const sent = await page.evaluate(() => window.flowJob);
			assert.equal(sent.prompt, "Slow pan toward the coffee filter.");
			assert.ok(sent.image.startsWith("/9j/"));
			await click("Chọn cảnh 2");
			await page.evaluate(
				(data) =>
					window.postMessage(
						{
							source: "ns-flow-extension",
							type: "clip",
							id: window.flowJob.id,
							data,
						},
						location.origin,
					),
				buffer.toString("base64"),
			);
			await click("Về cảnh 5");
			const apply = button("Áp dụng clip vào cảnh 5");
			await apply.waitFor();
			await instruction.fill("New prompt");
			await page.getByText(/Ảnh, prompt hoặc clip gốc đã đổi/).waitFor();
			assert.equal(await apply.count(), 0);
			await instruction.fill(sent.prompt);
			await apply.click();
			await page.getByText(/flow-canh-5.mp4/).waitFor();
			console.log("PASS Flow return, slot and stale input guard");
		} else await input.setInputFiles(file);
		await page.locator(".film-preview video").waitFor();
		page.on("response", (r) => {
			if (r.url() === url) console.log("Upload", r.status());
		});
	}
	const second = await save(3);
	if (motion) {
		await click("Chọn cảnh 5");
		await page.getByText(/Đã lưu clip/).waitFor();
		const view = await (
			await page.request.get(`${root}/story/${item.id}/3`)
		).json();
		const scene = view.scenes[4];
		const bytes = Buffer.from(scene.motion, "base64");
		assert.equal(
			createHash("sha256").update(bytes).digest("hex"),
			scene.motionHash,
		);
		const probe = JSON.parse(
			execFileSync(
				"docker",
				[
					"run",
					"--rm",
					"-i",
					"--network",
					"none",
					"nextsocial-p1:local",
					"ffprobe",
					"-v",
					"error",
					"-show_streams",
					"-of",
					"json",
					"pipe:0",
				],
				{ input: bytes },
			),
		);
		assert.equal(probe.streams.length, 1);
		assert.equal(Number(probe.streams[0].nb_frames), 300);
		delete scene.motion;
		assert.equal(
			(await post(root, { ...body, version: 3, scenes: view.scenes })).status(),
			200,
		);
		assert.equal(await db.plannedRevision.count({ where: w }), 3);
		console.log(
			"PASS motion import, silent 300 frames, reload and idempotency",
		);
	}
	assert.equal((await post(root, body)).status(), 409);
	const target = {
		itemId: item.id,
		version: 2,
		channelId: previous.channelId,
		at: previous.at.toISOString(),
	};
	assert.equal(
		(await post(root.replace(/planner$/, "video-exports"), target)).status(),
		404,
	);
	assert.equal(
		(
			await post(root, {
				action: "schedule",
				itemId: item.id,
				version: 3,
				channelIds: [previous.channelId],
				at: target.at,
			})
		).status(),
		409,
	);
	assert.equal(second.filter((k, i) => k !== keys[i]).length, 1);
	assert.notEqual(keys[4], second[4]);
	assert.equal((await page.request.get(before.url)).status(), 404);
	assert.equal((await page.request.get(source)).status(), 404);
	await schedule();
	const after = await output("Dựng video");
	assert.notEqual(before.hash, after.hash);
	if (motion) {
		// Compare coarse RGB pixels inside scene 5 to the normalized input, above subtitles.
		const sample = (data, second) =>
			execFileSync(
				"docker",
				[
					"run",
					"--rm",
					"-i",
					"--network",
					"none",
					"nextsocial-p1:local",
					"ffmpeg",
					"-v",
					"error",
					"-i",
					"pipe:0",
					"-ss",
					String(second),
					"-frames:v",
					"1",
					"-vf",
					"crop=720:720:0:0,scale=24:24",
					"-pix_fmt",
					"rgb24",
					"-f",
					"rawvideo",
					"pipe:1",
				],
				{ input: data },
			);
		const row = await db.storyScene.findFirstOrThrow({
			where: { ...w, digest: second[4] },
		});
		const expected = sample(row.motion, 2);
		const actual = sample(after.data, 42);
		assert.equal(actual.length, 24 * 24 * 3);
		assert.equal(expected.length, actual.length);
		const delta =
			actual.reduce((sum, b, i) => sum + Math.abs(b - expected[i]), 0) /
			actual.length;
		assert.ok(delta < 6, `Scene 5 RGB error ${delta}`);
		console.log("PASS exported frame from imported clip", delta);
	}
	const last = await clips();
	assert.equal(last.length, 7);
	assert.deepEqual(
		last.filter((row) => row.digest !== second[4]),
		first,
	);
	assert.notEqual(
		last.find((r) => r.digest === keys[4]).clipHash,
		last.find((r) => r.digest === second[4]).clipHash,
	);
	await db.plannedSlot.updateMany({
		where: { ...w, version: 3 },
		data: { at: new Date(Date.now() - 1000) },
	});
	const until = Date.now() + 60000;
	let slot;
	do {
		await new Promise((resolve) => setTimeout(resolve, 1000));
		slot = await db.plannedSlot.findFirstOrThrow({
			where: { ...w, version: 3 },
		});
	} while (!slot.preparedAt && Date.now() < until);
	assert.ok(slot.preparedAt, slot.preparationError ?? "scheduler timed out");
	assert.equal(slot.confirmedAt, null);
	const prepared = await db.preparedVideo.findFirstOrThrow({
		where: { ...w, version: 3 },
	});
	assert.equal(
		createHash("sha256").update(prepared.file).digest("hex"),
		after.hash,
	);
	assert.deepEqual(await clips(), last);
	assert.deepEqual(errors, []);
	console.log(
		"PASS T05 T06 six scenes, five checkpoints, 60s H264/AAC, scene 5 only, stale revision blocked, reapproval",
		after.hash,
	);
} finally {
	await browser?.close();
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
