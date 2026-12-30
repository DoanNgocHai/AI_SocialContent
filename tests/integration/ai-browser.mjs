import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import {
	creativePrompt,
	creativeSchema,
	providerInstruction,
	topicRequest,
} from "@ns/contracts";
import { database, passwordHash } from "@ns/database";
import { editorialFixture } from "./editorial-fixture.mjs";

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
	const context = await browser.newContext();
	const page = await context.newPage();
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
	await button("Chỉnh chi tiết").waitFor();
	await mkdir(".local/ai", { recursive: true });
	const topic =
		"Cà phê sữa đá Việt Nam. Thứ tự 6 cảnh gồm giới thiệu nguyên liệu, tráng phin và cho sữa đặc vào ly, cho cà phê xay vào phin, châm nước nóng, chờ cà phê nhỏ giọt rồi khuấy, cuối cùng thêm đá.";
	const item = await db.plannedItem.findFirstOrThrow({ where: w });
	const root = `${API_BASE_URL}/api/v1/workspaces/${ws.id}/studio-ai`;
	const post = (url, data) =>
		page.request.post(url, {
			headers: { Origin: APP_BASE_URL, "X-NextSocial": "1" },
			data,
			timeout: 180000,
		});
	const send = {
		itemId: item.id,
		version: 1,
		task: "script",
		runId: randomUUID(),
		text: topic,
	};
	assert.equal(
		(await post(root.replace(ws.id, randomUUID()), send)).status(),
		403,
	);
	assert.equal((await post(root, { ...send, model: "paid" })).status(), 422);
	assert.equal((await post(root, { ...send, version: 3 })).status(), 409);
	const routing = process.argv.includes("--routing");
	const models = `${root}/models`;
	const knowledgeTest = process.argv.includes("--skills-knowledge");
	if (process.argv.includes("--skills") || knowledgeTest) {
		const expectedPack = knowledgeTest ? "knowledge@1" : "mystery@1";
		const url = root + "/video-skills";
		const original = page.url();
		const get = async () => (await page.request.get(url)).json();
		await page.goto(APP_BASE_URL + "/workspaces/" + ws.id + "/video-skills");
		await click(knowledgeTest ? "Kiến thức" : "Bí ẩn");
		await page.getByLabel("Tên mẫu", { exact: true }).fill("Ký ức");
		await page
			.getByRole("textbox", { name: "Kịch bản", exact: true })
			.fill("Lần theo vật chứng trong ngăn bàn.");
		await page.getByText(/Quy tắc sản xuất/).click();
		await page.getByLabel("Nhịp dựng gợi ý").selectOption("8");
		await page
			.getByRole("textbox", { name: "Góc máy", exact: true })
			.fill("Góc nhìn qua vai");
		await click("Lưu phiên bản 1");
		await page.getByText("Đã lưu phiên bản 1.", { exact: true }).waitFor();
		const first = (await get()).skills[0];
		assert.equal(first.name, "Ký ức");
		assert.equal(first.production.packId, expectedPack);
		assert.equal(
			(
				await post(url, {
					...first,
					action: "save",
					revision: 2,
					production: { ...first.production, packId: "knowledge@99" },
				})
			).status(),
			422,
		);
		assert.equal(first.production.pace, 8);
		assert.equal(first.production.camera, "Góc nhìn qua vai");
		const save = { ...first, action: "save" };
		assert.equal((await post(url, save)).status(), 200);
		assert.equal((await post(url, { ...save, name: "Khác" })).status(), 409);
		assert.equal((await post(url, { ...save, shot: "" })).status(), 422);
		assert.equal(
			(await post(url.replace(ws.id, randomUUID()), save)).status(),
			403,
		);
		await page.getByLabel("Kênh mặc định").selectOption(item.channelId);
		await click("Đặt làm mặc định");
		await page.getByText("Đã cập nhật mặc định của kênh.").waitFor();
		await page
			.getByRole("textbox", { name: "Kịch bản", exact: true })
			.fill("Kể từ góc nhìn người em.");
		await click("Lưu phiên bản 2");
		await page.getByText("Đã lưu phiên bản 2.").waitFor();
		await page.getByLabel("Lịch sử phiên bản").selectOption("1");
		assert.equal(
			await page
				.getByRole("textbox", { name: "Kịch bản", exact: true })
				.inputValue(),
			first.story,
		);
		await click("Nhân bản");
		await click("Lưu phiên bản 1");
		await page.getByText("Đã lưu phiên bản 1.").waitFor();
		const data = await get();
		assert.equal(data.skills.length, 3);
		assert.ok(data.skills.every((s) => s.production.packId === expectedPack));
		assert.equal(
			data.channels.find((c) => c.id === item.channelId).videoDefault.revision,
			1,
		);
		assert.notEqual(data.skills[0].skillId, first.skillId);
		assert.equal(
			data.channels.find((c) => c.id !== item.channelId).videoDefault,
			null,
		);
		const target = { skillId: first.skillId, revision: 1 };
		const pin = {
			action: "pin",
			channelId: item.channelId,
			target,
			previous: null,
		};
		assert.equal((await post(url, pin)).status(), 200);
		assert.equal((await post(url, { ...pin, target: null })).status(), 409);
		assert.equal(
			(await post(url, { ...pin, channelId: randomUUID() })).status(),
			404,
		);
		assert.equal(
			(
				await post(url, {
					...pin,
					previous: target,
					target: { ...target, skillId: randomUUID() },
				})
			).status(),
			404,
		);
		for (const width of [390, 820, 1440]) {
			await page.setViewportSize({ width, height: 860 });
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
			);
		}
		await page.goto(original);
		await page
			.getByText("Bộ skill video · Ký ức · v1", { exact: true })
			.waitFor();
		await page.getByText("Chỉ dẫn AI theo tác vụ", { exact: true }).click();
		assert.equal(
			await page
				.getByRole("textbox", { name: "Kịch bản", exact: true })
				.first()
				.inputValue(),
			first.story,
		);
		await click("Phân cảnh linh hoạt");
		await click("Đã có kịch bản");
		assert.equal(await page.getByLabel("Nhịp hình").inputValue(), "8");
		await click("Bản 60 giây");
		await click("Chỉnh chi tiết");
		await click("Lưu phân cảnh");
		await page
			.getByText(/Đã lưu bản 1$/)
			.first()
			.waitFor({ timeout: 6000 });
		assert.equal(
			(await post(url, { ...pin, target: null, previous: target })).status(),
			200,
		);
		await page.reload();
		await page
			.getByText("Bộ skill video · Ký ức · v1", { exact: true })
			.waitFor();
		const { content } = await db.boardRevision.findFirstOrThrow({
			where: { ...w, itemId: item.id, revision: 1 },
		});
		assert.deepEqual(content.skills.source, target);
		assert.equal(content.skills.production.packId, expectedPack);
		assert.equal(content.skills.story.instruction, first.story);
		assert.equal(
			(await get()).channels.find((c) => c.id === item.channelId).videoDefault,
			null,
		);
		if (knowledgeTest) {
			const available = await (await page.request.get(models)).json();
			const model = "gemini:gemini-3.8-flash";
			await page.route("**/studio-ai/models", (r) =>
				r.fulfill({
					json: { ...available, enabled: true, cloud: [model], quotas: [] },
				}),
			);
			const sky = JSON.parse(
				await readFile("tests/fixtures/sky-example.json", "utf8"),
			);
			const question = "Vì sao ánh sáng bị tán xạ?";
			const received = [];
			await page.route("**/studio-ai", (r) => {
				const cmd = r.request().postDataJSON();
				received.push(cmd);
				const requestPlan = topicRequest(
					cmd.packId,
					cmd.instruction,
					JSON.parse(cmd.text),
				);
				return r.fulfill({
					json: {
						task: "creative",
						model,
						output: requestPlan.parse(editorialFixture(sky)).output,
					},
				});
			});
			await page.reload();
			await click("Phân cảnh linh hoạt");
			await click("Từ chủ đề");
			await page.getByRole("textbox", { name: "Chủ đề video" }).fill(question);
			const details = page
				.locator("details")
				.filter({ has: page.getByText("Dữ liệu gửi cho AI", { exact: true }) });
			await details.locator("summary").click();
			const disclosed = JSON.parse(await details.locator("pre").innerText());
			const displayed = await details.locator("p").innerText();
			assert.equal(disclosed.topic, question);
			assert.ok(displayed.includes("editorial.selected"));
			await details.locator("summary").click();
			let confirmation = "";
			page.once("dialog", async (d) => {
				confirmation = d.message();
				await d.accept();
			});
			await click("Viết kịch bản và chia cảnh");
			await page.getByText(/8 cảnh · 18 khung hình/).waitFor();
			assert.equal(received.length, 1);
			assert.match(confirmation, /một lượt/);
			assert.deepEqual(JSON.parse(received[0].text), disclosed);
			assert.equal(
				displayed,
				topicRequest(received[0].packId, first.story, disclosed)
					.system.replace(/\s+/gu, " ")
					.trim(),
			);
			assert.equal(received[0].instruction, first.story);
			assert.equal(received[0].packId, expectedPack);
			assert.deepEqual(received[0].skillRef, target);
			assert.equal(received[0].mode, "topic");
			await click("Lưu phân cảnh");
			await page
				.locator("[data-sequence]")
				.getByText("Đã lưu bản 2", { exact: true })
				.waitFor();
			await page.reload();
			await page.getByText(/8 cảnh · 18 khung hình/).waitFor();
			const latest = await db.boardRevision.findFirstOrThrow({
				where: { ...w, itemId: item.id, revision: 2 },
			});
			const seq = latest.content.sequence;
			assert.equal(new Set(seq.shots.map((shot) => shot.chapter)).size, 4);
			assert.equal(seq.route.formatId, "knowledge@1");
			assert.equal(seq.route.domain, "science");
			assert.deepEqual(latest.content.skills.source, target);
			console.log(
				"PASS edited pinned knowledge, four sections, 18 frames, revision 2 reloaded",
			);
		}
		const competing = await Promise.all(
			["Bản A", "Bản B"].map((name) =>
				post(url, { ...save, name, revision: 3 }),
			),
		);
		assert.deepEqual(
			competing.map((response) => response.status()).sort(),
			[200, 409],
		);
		await db.membership.updateMany({ where: w, data: { role: "CREATOR" } });
		assert.equal((await post(url, save)).status(), 403);
		assert.deepEqual((await get()).channels, []);
		assert.deepEqual(errors, []);
		console.log(
			"PASS skills create, duplicate, versions, channel pin, snapshot, conflict, roles, isolation and responsive",
		);
	} else if (process.argv.includes("--eleven")) {
		assert.match(
			execFileSync(
				"docker",
				["inspect", "--format", "{{json .Config.Cmd}}", "ns-video-test-api-1"],
				{ encoding: "utf8" },
			),
			/eleven-mock[.]mjs/,
		);
		const endpoint = root + "/speech";
		const req = () => ({ consent: true, runId: randomUUID() });
		const connect = (revision, type) =>
			post(endpoint, {
				revision,
				action: "connect",
				key: "test-eleven-key-" + type,
			});
		const preview = () => post(endpoint + "/preview", req());
		assert.equal(
			(
				await page.request.get(endpoint.replace(ws.id, "missingworkspace"))
			).status(),
			403,
		);
		assert.equal((await connect(0, "paid")).status(), 403);
		assert.equal((await connect(0, "unknown")).status(), 403);
		assert.equal((await connect(0, "quota")).status(), 200);
		assert.equal((await preview()).status(), 429);
		assert.equal((await connect(1, "bad")).status(), 200);
		assert.equal((await preview()).status(), 422);
		assert.equal(
			(await post(endpoint, { action: "remove", revision: 2 })).status(),
			200,
		);
		await page.getByRole("link", { name: "Về NextSocial" }).click();
		await page.getByRole("link", { name: "Cài đặt AI", exact: true }).click();
		const info = await (await page.request.get(models)).json();
		const cloud = [
			"openai:gpt-test",
			"gemini:gemini-test",
			"openai:gpt-image-test",
		];
		let changed;
		await page.route(models, (route) => {
			if (route.request().method() === "POST")
				changed = route.request().postDataJSON();
			return route.fulfill({ json: { ...info, cloud, ...changed } });
		});
		await click("Model theo tác vụ");
		await page.getByRole("heading", { name: "Model theo tác vụ" }).waitFor();
		await page.getByLabel("Kịch bản", { exact: false }).selectOption(cloud[0]);
		await page.getByText("Cho phép sử dụng model").click();
		await page.getByRole("checkbox", { name: cloud[1] }).uncheck();
		await click("Lưu model mặc định");
		await page.getByText("Đã lưu mặc định workspace.").waitFor();
		assert.equal(changed.defaults.script, cloud[0]);
		assert.deepEqual(changed.disabled, [cloud[1]]);
		await page.unroute(models);
		await click("Giọng đọc");
		await page.getByLabel("Khóa API ElevenLabs").fill("test-eleven-key-valid");
		await click("Kết nối ElevenLabs");
		await page.getByText(/Đã xác minh gói Free/).waitFor();
		const stored = await db.studioProvider.findFirstOrThrow({
			where: { ...w, provider: "elevenlabs" },
		});
		assert.ok(
			stored.credential && !stored.credential.includes("test-eleven-key"),
		);
		assert.ok(
			!(await (await page.request.get(endpoint)).text()).includes(
				"test-eleven-key",
			),
		);
		await page.getByLabel("Giọng mặc định").selectOption("premium");
		page.once("dialog", (d) => d.accept());
		await click("Nghe thử tiếng Việt");
		await page.getByText(/ElevenLabs yêu cầu gói trả phí/).waitFor();
		assert.equal(
			(await (await page.request.get(endpoint)).json()).voiceId,
			"one",
		);
		await page.getByLabel("Giọng mặc định").selectOption("two");
		await page.getByLabel("Model giọng đọc").selectOption("eleven_v3");
		page.once("dialog", (d) => d.accept());
		await click("Nghe thử tiếng Việt");
		await page.waitForFunction(
			() => document.querySelector(".speech-config audio")?.currentTime > 0,
		);
		assert.equal(
			(await (await page.request.get(endpoint)).json()).voiceId,
			"one",
		);
		await click("Lưu giọng đọc");
		await page.getByText(/Đã lưu giọng cho workspace/).waitFor();
		for (const width of [390, 820, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			assert.ok(
				await page
					.locator(".speech-config")
					.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
			);
		}
		page.once("dialog", (d) => d.accept());
		await click("Nghe thử tiếng Việt");
		await page.waitForFunction(
			() => document.querySelector(".speech-config audio")?.duration === 2,
		);
		assert.deepEqual(
			(await Promise.all([preview(), preview()])).map((r) => r.status()).sort(),
			[200, 409],
		);
		await page.goto(APP_BASE_URL + "/workspaces/" + ws.id + "/video-skills");
		await click("Kể chuyện");
		await page.getByText(/Quy tắc sản xuất/).click();
		await page.getByLabel("Giọng đọc của mẫu").selectOption("one");
		await click("Lưu phiên bản 1");
		await page.getByText("Đã lưu phiên bản 1.").waitFor();
		await page.getByLabel("Kênh mặc định").selectOption(item.channelId);
		await click("Đặt làm mặc định");
		await page.getByText("Đã cập nhật mặc định của kênh.").waitFor();
		assert.equal(
			(await (await page.request.get(endpoint)).json()).voiceId,
			"two",
		);
		await page.goto(
			APP_BASE_URL + "/workspaces/" + ws.id + "/studio?item=" + item.id,
		);
		await click("Phân cảnh linh hoạt");
		await click("Đã có kịch bản");
		await page.getByLabel("Lời kể đầy đủ").fill("Một buổi sáng.\n\nNắng nhẹ.");
		await click("Chia nhanh trên máy");
		page.once("dialog", (d) => d.accept());
		const voiceSettings = page.getByRole("link", { name: /Cài đặt giọng đọc/ });
		assert.equal(
			await voiceSettings.getAttribute("href"),
			"/workspaces/" + ws.id + "/ai?tab=speech",
		);
		await click("Tạo giọng cho 2 shot còn thiếu");
		await page.getByText(/2\/2 shot có bản thu/).waitFor();
		await page.reload();
		await page.getByText(/2\/2 shot có bản thu/).waitFor();
		const board = await (
			await page.request.get(root + "/board/" + item.id + "/1")
		).json();
		assert.ok(
			board.board.sequence.shots.every(
				(row) => row.durationMs === 2000 && row.voiceDigest,
			),
		);
		assert.equal(
			(await post(endpoint, { action: "remove", revision: 0 })).status(),
			409,
		);
		const voiceApi = root + "/board/" + item.id + "/1/speech";
		const routeBefore = await (await page.request.get(voiceApi)).json();
		assert.equal(routeBefore.provider, "elevenlabs");
		await page.goto(APP_BASE_URL + "/workspaces/" + ws.id + "/ai?tab=speech");
		await click("VieNeu");
		const picker = page.getByLabel(/Giọng VieNeu ·/);
		await picker.waitFor();
		await page.getByLabel("Tìm giọng").fill("ke chuyen");
		await page.getByLabel("Vùng miền").selectOption("south");
		await page.getByLabel("Giới tính").selectOption("female");
		assert.equal(await picker.inputValue(), "ban-mai");
		assert.equal(await picker.locator("option").count(), 1);
		await button("Nghe thử tiếng Việt").focus();
		await page.keyboard.press("Enter");
		await page.waitForFunction(
			() => document.querySelector(".speech-config audio")?.currentTime > 0,
		);
		assert.equal(
			(await (await page.request.get(endpoint)).json()).vieNeu,
			undefined,
		);
		assert.equal(
			(await page.request.get(endpoint + "/vieneu/bad-link/sample")).status(),
			422,
		);
		const synth = (voiceId) =>
			post(endpoint + "/preview", {
				...req(),
				selection: {
					model: "vieneu-v4",
					voiceId,
					revision: routeBefore.revision,
				},
			});
		assert.equal((await synth("quota")).status(), 429);
		assert.equal((await synth("bad-file")).status(), 422);
		assert.equal((await synth("made-up")).status(), 422);
		assert.equal((await synth("ban-mai")).status(), 200);
		await click("Lưu giọng đọc");
		await page.getByText(/Đã lưu giọng cho workspace/).waitFor();
		await page.reload();
		await page.getByText("Mặc định · VieNeu · Ban Mai").waitFor();
		const routeAfter = await (await page.request.get(voiceApi)).json();
		assert.equal(routeAfter.provider, "vieneu");
		const shot = (route) =>
			post(voiceApi, { ...req(), route, text: "Buổi sáng dịu dàng." });
		assert.equal((await shot(routeBefore)).status(), 409);
		assert.equal((await shot(undefined)).status(), 409);
		const speech = await shot(routeAfter);
		assert.equal(speech.status(), 200);
		assert.equal((await speech.json()).durationMs, 1500);
		const keyBox = page.getByLabel("Khóa API VieNeu");
		const apiKey = "vn_mock_valid_123456789";
		await keyBox.fill("vn_mock_invalid_123456");
		await click("Kết nối VieNeu");
		await page.getByText(/Khóa VieNeu không hợp lệ/).waitFor();
		await keyBox.fill(apiKey);
		await click("Kết nối VieNeu");
		await page.getByText(/Đã xác minh và lưu khóa VieNeu/).waitFor();
		const status = await (await page.request.get(endpoint)).json();
		assert.equal(status.vieNeuBalance, 1234);
		assert.ok(!JSON.stringify(status).includes(apiKey));
		const vault = await db.studioProvider.findFirstOrThrow({
			where: { ...w, provider: "elevenlabs" },
		});
		assert.ok(vault.credential && !vault.credential.includes(apiKey));
		const withKey = await (await page.request.get(voiceApi)).json();
		assert.equal(withKey.vieNeuKey, true);
		assert.equal((await shot(withKey)).status(), 409);
		const paid = await post(voiceApi, {
			...req(),
			route: withKey,
			text: "Xin chào.",
			confirmVieNeuTokens: true,
		});
		assert.equal(paid.status(), 200);
		assert.equal((await paid.json()).durationMs, 2500);
		await page.reload();
		await page.getByText(/Đã kết nối VieNeu/).click();
		await click("Kiểm tra số dư");
		await page.getByText(/Đã xác minh và lưu khóa VieNeu/).waitFor();
		await page.waitForFunction(
			() => document.querySelector(".speech-config details")?.open === true,
		);
		page.once("dialog", (d) => d.accept());
		await click("Gỡ khóa VieNeu");
		await page.getByText(/Đã gỡ khóa VieNeu/).waitFor();
		assert.equal(
			(await (await page.request.get(endpoint)).json()).vieNeuBalance,
			undefined,
		);
		assert.equal((await shot(withKey)).status(), 409);
		console.log(
			"PASS VieNeu keyed speech, authenticated balance, encrypted key, explicit consent, revoke",
		);
		await click("ElevenLabs");
		assert.equal(await page.getByLabel("Giọng mặc định").inputValue(), "two");
		await click("Lưu giọng đọc");
		await page.getByText(/Đã lưu giọng cho workspace/).waitFor();
		assert.equal(
			(await (await page.request.get(voiceApi)).json()).provider,
			"elevenlabs",
		);
		assert.equal((await preview()).status(), 200);
		console.log(
			"PASS VieNeu sample playback, search, quota, no fallback, WAV 24k to PCM 16k, consent binding, restore ElevenLabs",
		);
		await db.membership.updateMany({ where: w, data: { role: "CREATOR" } });
		assert.equal((await page.request.get(endpoint)).status(), 403);
		assert.equal((await page.request.get(endpoint + "/vieneu")).status(), 403);
		assert.equal(
			(await page.request.get(endpoint + "/vieneu/ban-mai/sample")).status(),
			403,
		);
		assert.equal((await preview()).status(), 403);
		assert.deepEqual(errors, []);
		console.log(
			"PASS ElevenLabs mock, encrypted vault, permissions, quota/paid/unknown/bad audio, preview, concurrency, 2 shots saved and reloaded",
		);
	} else if (process.argv.includes("--trash")) {
		const home = APP_BASE_URL + "/workspaces/" + ws.id + "/studio";
		const planner = root.replace("/studio-ai", "/planner");
		const cmd = {
			action: "trashProject",
			itemId: item.id,
			version: 1,
			studioRevision: 0,
		};
		const open = page.getByRole("link", { name: /Mở dự án Cà phê/ });
		await page.goto(home);
		const remove = "Xóa dự án Cà phê sữa đá";
		await button(remove).waitFor();
		page.once("dialog", (d) => d.dismiss());
		await click(remove);
		assert.ok(await open.isVisible());
		assert.equal((await post(planner, { ...cmd, version: 2 })).status(), 409);
		assert.equal(
			(await post(planner.replace(ws.id, randomUUID()), cmd)).status(),
			403,
		);
		await db.membership.updateMany({ where: w, data: { role: "REVIEWER" } });
		assert.equal((await post(planner, cmd)).status(), 403);
		await db.membership.updateMany({ where: w, data: { role: "OWNER" } });
		page.once("dialog", (d) => d.accept());
		await click(remove);
		await button("Thùng rác (1)").waitFor();
		assert.equal(await open.count(), 0);
		const saved = await db.plannedItem.findFirstOrThrow({
			where: w,
			include: { revisions: true },
		});
		assert.ok(saved.studioDeletedAt);
		assert.equal(saved.version, 1);
		assert.equal(saved.revisions[0].text, "Cà phê phin tại nhà");
		assert.equal((await post(planner, cmd)).status(), 409);
		assert.equal(
			(await page.request.get(root + "/plan/" + item.id + "/1")).status(),
			404,
		);
		await page.goto(home + "?item=" + item.id);
		await page.getByText("Không tìm thấy dự án trong workspace này.").waitFor();
		await page.goto(home);
		await click("Thùng rác (1)");
		await click("Khôi phục Cà phê sữa đá");
		await open.waitFor();
		await page.reload();
		await open.waitFor();
		assert.equal((await post(planner, cmd)).status(), 409);
		assert.equal(
			(await db.plannedItem.findFirstOrThrow({ where: w })).studioRevision,
			2,
		);
		assert.equal(
			(await page.request.get(root + "/plan/" + item.id + "/1")).status(),
			200,
		);
		console.log(
			"PASS Studio trash, cancel, rights, workspace, stale state, preservation, restore and reload",
		);
	} else if (process.argv.includes("--knowledge")) {
		const home = APP_BASE_URL + "/workspaces/" + ws.id + "/studio";
		await page.goto(home);
		for (const name of [
			"Tại sao bầu trời lại có màu xanh?",
			"Lịch sử nghề in",
			"Phân biệt doanh thu và lợi nhuận",
		]) {
			await page.getByLabel("Phong cách", { exact: true }).selectOption("0");
			await page.getByLabel("Nội dung video").fill(name);
			await click("Tạo phân cảnh →");
			await page.getByRole("textbox", { name: "Chủ đề video" }).waitFor();
			assert.equal(
				await page
					.getByText(/Xem mẫu Kiến thức|Dùng mẫu 18|Kiến thức · Quan sát/)
					.count(),
				0,
			);
			await page
				.locator("summary")
				.filter({ hasText: "Phong cách video" })
				.click();
			await click("Kiến thức");
			await page.getByText("Dữ liệu gửi cho AI", { exact: true }).click();
			await page.getByText(/Chọn trục kể/).waitFor();
			await page.goto(home);
		}
		console.log("PASS neutral skill across three topics");
	} else if (process.argv.includes("--studio-v3")) {
		const home = APP_BASE_URL + "/workspaces/" + ws.id + "/studio";
		await page.goto(home);
		const inspect = async (label) => {
			for (const width of [390, 820, 1440]) {
				await page.setViewportSize({ width, height: 930 });
				for (const theme of ["light", "dark"]) {
					await page.evaluate((t) => {
						document.documentElement.dataset.theme = t;
						window.scrollTo(0, 0);
					}, theme);
					await page.screenshot({
						path: ".local/ai/v3-" + label + "-" + width + "-" + theme + ".png",
						fullPage: true,
					});
					assert.ok(
						await page.evaluate(
							() => document.documentElement.scrollWidth <= innerWidth,
						),
						label + " overflow " + width,
					);
				}
			}
		};
		await page.getByLabel("Nội dung video").waitFor();
		assert.ok(await page.getByLabel("Nội dung video").isDisabled());
		await inspect("home");
		const style = page.getByLabel("Phong cách", { exact: true });
		await style.focus();
		await style.press("ArrowDown");
		await page.getByLabel("Nội dung video").fill("Vì sao nước biển mặn?");
		await style.selectOption("mystery@1");
		assert.equal(
			await page.getByLabel("Nội dung video").inputValue(),
			"Vì sao nước biển mặn?",
		);
		await style.selectOption("tep");
		await inspect("tep-style");
		await button("Tạo phân cảnh →").press("Enter");
		await page.waitForURL("**/studio?item=*");
		const tepId = new URL(page.url()).searchParams.get("item");
		const tepDraft = (
			await (await page.request.get(root + "/board/" + tepId + "/1")).json()
		).board;
		assert.equal(tepDraft.skills.production.packId, "explain@1");
		assert.equal(tepDraft.sequence.series.characters[0].name, "Tép");
		assert.ok(tepDraft.sequence.series.characters[0].portrait);
		const fake = await (await page.request.get(models)).json();
		await page.route("**/studio-ai/models", (r) =>
			r.fulfill({
				json: {
					...fake,
					enabled: true,
					quotas: [],
					cloud: ["gemini:gemini-3.8-flash"],
				},
			}),
		);
		let sent;
		await page.route("**/studio-ai", (r) => {
			sent = r.request().postDataJSON();
			return r.fulfill({ json: { task: "error", reason: "WAITING_QUOTA" } });
		});
		await page.goto("about:blank");
		await page.goto(home + "?item=" + tepId);
		await page.getByRole("textbox", { name: "Chủ đề video" }).waitFor();
		assert.equal(
			await page.getByRole("textbox", { name: "Chủ đề video" }).inputValue(),
			"Vì sao nước biển mặn?",
		);
		await page.getByText("Dữ liệu gửi cho AI", { exact: true }).click();
		const brief = JSON.parse(
			await page.locator("[data-sequence] pre").last().innerText(),
		);
		assert.equal(brief.series.curious, true);
		assert.ok(
			!JSON.stringify(brief).includes(
				tepDraft.sequence.series.characters[0].portrait,
			),
		);
		assert.equal(sent, undefined);
		page.once("dialog", (d) => d.accept());
		await click("Viết kịch bản và chia cảnh");
		await page
			.getByText(/Đã hết hạn mức AI/)
			.first()
			.waitFor();
		assert.equal(sent.packId, "explain@1");
		assert.equal(sent.mode, "topic");
		assert.deepEqual(JSON.parse(sent.text), brief);
		assert.equal(sent.instruction, tepDraft.skills.story.instruction);
		await page.unroute("**/studio-ai");
		await page.unroute("**/studio-ai/models");
		console.log(
			"PASS TEP-07 style first, preserved topic, saved Tép character and AI brief",
		);
		const imageModel = "gemini:gemini-test-image";
		const imageData = (
			await readFile("apps/web/public/studio/tep-portrait.jpg")
		).toString("base64");
		const calls = [];
		await page.route("**/studio-ai/models", (r) =>
			r.fulfill({
				json: {
					...fake,
					enabled: true,
					canEdit: true,
					cloud: [imageModel],
					quotas: [],
				},
			}),
		);
		await page.route("**/studio-ai/playground", (r) => {
			const cmd = r.request().postDataJSON();
			calls.push(cmd);
			return r.fulfill({
				json: {
					cost: 0,
					ms: 12,
					output:
						calls.length === 2
							? { task: "error", reason: "WAITING_QUOTA" }
							: {
									task: "image",
									model: imageModel,
									mime: "image/jpeg",
									data: imageData,
								},
				},
			});
		});
		await page.goto(home);
		await style.selectOption("custom");
		assert.ok(await page.getByLabel("Nội dung video").isDisabled());
		const charName = page.getByLabel("Tên nhân vật mới", { exact: true });
		const traits = page.getByRole("textbox", {
			name: /Ngoại hình và trang phục/,
		});
		await charName.fill("Bông");
		await traits.fill("Thỏ trắng tai cụp, áo vàng");
		const generateImage = "Tạo một mẫu bằng AI";
		page.once("dialog", (d) => d.dismiss());
		await click(generateImage);
		assert.equal(calls.length, 0);
		page.once("dialog", (d) => d.accept());
		await click(generateImage);
		const sample = page.getByRole("button", { name: /Dùng mẫu 1 · Bông/ });
		await sample.waitFor();
		assert.equal(calls[0].consent, true);
		assert.equal(calls[0].model, imageModel);
		assert.match(calls[0].text, /Thỏ trắng/);
		page.once("dialog", (d) => d.accept());
		await click(generateImage);
		await page.getByText(/Đã hết hạn mức tạo ảnh/).waitFor();
		await inspect("character");
		await sample.press("Enter");
		await page.getByLabel("Nội dung video").fill("Vì sao có cầu vồng?");
		await click("Tạo phân cảnh →");
		await page.waitForURL("**/studio?item=*");
		const customId = new URL(page.url()).searchParams.get("item");
		const readCharacter = async () =>
			(
				await (
					await page.request.get(root + "/board/" + customId + "/1")
				).json()
			).board;
		const customSeries = (await readCharacter()).sequence.series;
		assert.doesNotMatch(customSeries.look, /mint|coral/i);
		const firstCharacter = customSeries.characters[0];
		assert.equal(firstCharacter.name, "Bông");
		assert.ok(
			firstCharacter.portrait &&
				firstCharacter.portrait !==
					tepDraft.sequence.series.characters[0].portrait,
		);
		await page.goto(home + "?item=" + customId);
		await page
			.locator("summary")
			.filter({ hasText: "Hồ sơ series · Bông" })
			.click();
		await page.getByText(/Đổi nhân vật · Thiết kế/).click();
		assert.equal(await charName.inputValue(), "Bông");
		let editorRequest;
		await page.route("**/studio-ai", (r) => {
			editorRequest = r.request().postDataJSON();
			return r.fulfill({
				json: {
					task: "image",
					model: imageModel,
					mime: "image/jpeg",
					data: imageData,
				},
			});
		});
		page.once("dialog", (d) => d.accept());
		await click(generateImage);
		await sample.waitFor();
		assert.equal(editorRequest.itemId, customId);
		assert.equal(editorRequest.task, "image");
		assert.equal(editorRequest.consent, true);
		await page.unroute("**/studio-ai");
		await charName.fill("Mây");
		await traits.fill("Mèo tím đội mũ xanh");
		await page
			.getByLabel(/Tải ảnh nhân vật/)
			.setInputFiles("apps/web/public/studio/tep-portrait.jpg");
		const replace = page.getByRole("button", { name: /Dùng mẫu 1 · Mây/ });
		page.once("dialog", (d) => d.dismiss());
		await replace.click();
		assert.equal(
			(await readCharacter()).sequence.series.characters[0].name,
			"Bông",
		);
		page.once("dialog", (d) => d.accept());
		await replace.click();
		await click("Lưu hồ sơ cùng phân cảnh");
		await page
			.getByText(/Đã lưu bản 2/)
			.first()
			.waitFor();
		const updatedCharacter = await readCharacter();
		assert.equal(updatedCharacter.sequence.series.characters[0].name, "Mây");
		assert.equal(
			updatedCharacter.sequence.series.characters[0].id,
			firstCharacter.id,
		);
		assert.ok(updatedCharacter.style.includes("Mây"));
		assert.equal(calls.length, 2);
		await page.unroute("**/studio-ai/playground");
		await page.unroute("**/studio-ai/models");
		console.log(
			"PASS TEP-08 cancel, preview, quota, select, persist, replace from upload",
		);
		await page.goto(home);
		await style.selectOption("custom");
		const savedHero = button("Dùng lại Mây khám phá");
		await savedHero.locator("img").waitFor();
		await savedHero.press("Enter");
		assert.equal(await savedHero.getAttribute("aria-pressed"), "true");
		await page.getByLabel("Nội dung video").fill("Vì sao mây bay?");
		await inspect("saved-hero");
		const unexpected = [];
		const trackReuse = (r) => {
			if (
				r.method() === "POST" &&
				/\/(image|flow-local|playground|studio-ai)$/.test(r.url())
			)
				unexpected.push(r.url());
		};
		page.on("request", trackReuse);
		await click("Tạo phân cảnh →");
		await page.waitForURL("**/studio?item=*");
		const nextEpisode = new URL(page.url()).searchParams.get("item");
		assert.notEqual(nextEpisode, customId);
		const reused = (
			await (
				await page.request.get(root + "/board/" + nextEpisode + "/1")
			).json()
		).board;
		assert.deepEqual(reused.sequence.series, updatedCharacter.sequence.series);
		assert.deepEqual(unexpected, []);
		page.off("request", trackReuse);
		assert.equal(reused.topic, "Vì sao mây bay?");
		assert.equal(reused.sequence.shots.length, 0);
		console.log(
			"PASS TEP-10 same-channel character, portrait, no image generation or upload",
		);
		await page.goto(home);
		await style.selectOption("2");
		await page.getByLabel("Tìm dự án", { exact: true }).fill("không tồn tại");
		await page.getByText("Không có dự án phù hợp.").waitFor();
		await click("Lời kể có sẵn");
		const script =
			"Sáng nay tôi pha một ly cà phê.\n\nNắng đã phủ kín hiên nhà.";
		await page.getByLabel("Nhập tệp lời kể").setInputFiles({
			name: "loi-ke.txt",
			mimeType: "text/plain",
			buffer: Buffer.from(script),
		});
		await page.waitForFunction(
			(s) =>
				document.querySelector('textarea[aria-label="Nội dung video"]')
					?.value === s,
			script,
		);
		await page.getByLabel("Phong cách", { exact: true }).selectOption("2");
		await click("Mở phân cảnh →");
		await page.waitForURL("**/studio?item=*");
		assert.equal(await page.getByLabel("Lời kể đầy đủ").inputValue(), script);
		await click("Chia nhanh trên máy");
		const upload = async () => {
			await page
				.getByLabel("Bản thu cho shot")
				.setInputFiles("apps/web/public/studio/coffee-0.mp3");
			await button("Gỡ bản thu").waitFor();
		};
		await upload();
		const voice = await db.boardVoice.findFirstOrThrow({ where: w });
		assert.equal(voice.durationMs, Math.ceil(voice.original.length / 32));
		const url = root + "/board/" + voice.itemId + "/1";
		const voiceUrl = url + "/voice/" + voice.digest;
		assert.equal(
			(await page.request.get(voiceUrl.replace(ws.id, randomUUID()))).status(),
			403,
		);
		assert.equal(
			(
				await post(url + "/voice", {
					data: Buffer.alloc(16001).toString("base64"),
				})
			).status(),
			400,
		);

		await click("Đọc liền mạch");
		await page.getByText(script, { exact: true }).first().waitFor();
		await click("Theo từng cảnh");
		await button("Timeline shot 2").press("Enter");
		assert.equal(
			await button("Timeline shot 2").getAttribute("aria-pressed"),
			"true",
		);
		await upload();
		assert.equal(await db.boardVoice.count({ where: w }), 1);
		await click("Sửa lời đọc");
		await page.getByLabel("Lời đọc shot 2").fill("Nắng nhẹ trên hiên.");
		await click("Áp dụng lời đọc");
		await button("Thêm bản thu").waitFor();
		await click("▷ Xem trước");
		await click("Dừng xem trước");
		await click("Lưu phân cảnh");
		await page
			.locator("[data-sequence]")
			.getByText("Đã lưu bản 2", { exact: true })
			.waitFor();
		await page.reload();
		await button("Timeline shot 2").waitFor();
		await button("Gỡ bản thu").waitFor();
		const saved = await (await page.request.get(url)).json();
		const first = saved.board.sequence.shots[0];
		assert.equal(first.voiceDigest, voice.digest);
		assert.equal(first.durationMs, voice.durationMs);
		assert.equal(saved.board.sequence.shots[1].voiceDigest, undefined);
		first.durationMs++;
		assert.equal((await post(url, saved)).status(), 400);
		first.durationMs--;
		first.voiceDigest = "b".repeat(64);
		assert.equal((await post(url, saved)).status(), 400);
		await page.evaluate(() => {
			const play = HTMLMediaElement.prototype.play;
			HTMLMediaElement.prototype.play = function () {
				this.addEventListener(
					"ended",
					() => {
						window.playedMs = this.duration * 1000;
					},
					{ once: true },
				);
				return play.call(this);
			};
		});
		await click("▷ Xem trước");
		await page.waitForFunction(() => window.playedMs > 0);
		assert.ok(
			Math.abs(
				(await page.evaluate(() => window.playedMs)) - voice.durationMs,
			) < 2,
		);
		await page
			.locator('button[aria-label="Timeline shot 2"][aria-pressed="true"]')
			.waitFor();
		await click("Dừng xem trước");
		console.log(
			"PASS voice playback, edit, reload, scope and duration",
			voice.durationMs,
		);
		await click("Đọc liền mạch");
		await page
			.getByText("Sáng nay tôi pha một ly cà phê. Nắng nhẹ trên hiên.", {
				exact: true,
			})
			.waitFor();
		await click("Theo từng cảnh");
		await inspect("script");
		await click("Duyệt và tạo ảnh →");
		await button("Tạo 2 ảnh còn thiếu · 0 credit").waitFor();
		await inspect("review");
		await page.getByRole("link", { name: "← Dự án" }).click();
		await style.selectOption("0");
		await page.getByLabel("Nội dung video").fill("Ly cà phê đầu ngày");
		await click("Tạo phân cảnh →");
		await page.getByRole("textbox", { name: "Chủ đề video" }).waitFor();
		assert.equal(
			await page.getByRole("textbox", { name: "Chủ đề video" }).inputValue(),
			"Ly cà phê đầu ngày",
		);
		const available = await (await page.request.get(models)).json();
		await page.route("**/studio-ai/models", (r) =>
			r.fulfill({
				json: {
					...available,
					enabled: true,
					cloud: ["gemini:gemini-3.8-flash", "gemini:gemini-3.5-flash-lite"],
					quotas: topicCalls
						? [
								{
									model: "gemini:gemini-3.8-flash",
									paused: true,
									rpm: 5,
									rpd: 20,
									tpm: 250000,
									recent: 1,
									reserved: 100,
									used: 1,
								},
							]
						: [],
				},
			}),
		);
		let topicCalls = 0;
		await page.route("**/studio-ai", (r) => {
			const cmd = r.request().postDataJSON();
			assert.equal(cmd.mode, "topic");
			assert.equal(cmd.packId, "auto@1");
			assert.equal(JSON.parse(cmd.text).topic, "Ly cà phê đầu ngày");
			topicCalls++;
			if (topicCalls === 1) {
				assert.equal(cmd.model, "gemini:gemini-3.8-flash");
				return r.fulfill({ json: { task: "error", reason: "UNAVAILABLE" } });
			}
			assert.equal(cmd.model, "gemini:gemini-3.5-flash-lite");
			return r.fulfill({
				json: {
					task: "creative",
					model: cmd.model,
					output: {
						mode: "topic",
						shots: Array.from({ length: 6 }, (_, i) => ({
							chapter: "Buổi sáng",
							scene: ["Pha cà phê", "Rót vào ly", "Thưởng thức"][
								Math.floor(i / 2)
							],
							narration: "Lời kể số " + i,
							visual: "Coffee angle " + i,
							motion: "Slow push in",
						})),
					},
				},
			});
		});
		await page.reload();
		const createTopic = "Viết kịch bản và chia cảnh";
		const cancelTopic = page.waitForEvent("dialog").then((d) => d.dismiss());
		await Promise.all([cancelTopic, click(createTopic)]);
		assert.equal(topicCalls, 0);
		page.once("dialog", (d) => d.accept());
		await click(createTopic);
		await page
			.getByRole("status")
			.filter({ hasText: /tạm thời không phản hồi/ })
			.waitFor();
		assert.equal(topicCalls, 1);
		page.once("dialog", (d) => d.accept());
		await click(createTopic);
		await page.getByText(/3 cảnh · 6 khung hình/).waitFor();
		assert.equal(topicCalls, 2);
		await page
			.getByText("Pha cà phê · 2 khung hình", { exact: true })
			.waitFor();
		await click("Duyệt và tạo ảnh →");
		await button("Tạo 6 ảnh còn thiếu · 0 credit").waitFor();
		await click("Lưu phân cảnh");
		await page
			.locator("[data-sequence]")
			.getByText("Đã lưu bản 1", { exact: true })
			.waitFor();
		await page.reload();
		await page.getByText(/3 cảnh · 6 khung hình/).waitFor();
		const topicItem = new URL(page.url()).searchParams.get("item");
		assert.ok(topicItem);
		const row = await db.boardRevision.findFirstOrThrow({
			where: { ...w, itemId: topicItem, revision: 1 },
		});
		assert.deepEqual(row.content.sequence.route, {
			packId: "auto@1",
			formatId: "shots@1",
			revision: 1,
			domain: "general",
			narrative: "adaptive",
		});
		console.log(
			"PASS topic, cancel, 3 scenes with 6 independent frames, gallery, save and reload",
		);
		await click("Bản 60 giây");
		await button("Chỉnh chi tiết").waitFor();
		assert.equal(
			await page
				.getByRole("textbox", { name: "Ý tưởng video", exact: true })
				.inputValue(),
			"Ly cà phê đầu ngày",
		);
		assert.deepEqual(errors, []);
		console.log(
			"PASS Studio V3 home, search, creation, timeline, playback, save, reload, director, responsive themes",
		);
	} else if (process.argv.includes("--sequence")) {
		const url = root + "/board/" + item.id + "/1";
		const read = async () => (await page.request.get(url)).json();
		const panel = page.getByRole("group", { name: /Bộ skill video/ });
		const toggle = panel.locator("summary");
		await toggle.click();
		const prompts = panel.getByRole("textbox");
		const variants = [new Set(), new Set(), new Set()];
		for (const name of [
			"AI tự chọn",
			"Kể chuyện",
			"Kiến thức",
			"Giải thích hiện tượng",
			"Hướng dẫn",
			"Bí ẩn",
			"Sản phẩm",
		]) {
			await click(name);
			assert.equal(await button(name).getAttribute("aria-pressed"), "true");
			for (const [index, values] of variants.entries()) {
				const value = await prompts.nth(index).inputValue();
				assert.ok(value.length >= 3 && value.length <= 800);
				values.add(value);
			}
		}
		assert.deepEqual(
			variants.map((v) => v.size),
			[7, 7, 7],
		);
		await prompts.nth(2).fill("Cận chi tiết máy pha cà phê");
		page.once("dialog", (d) => d.dismiss());
		await click("Hướng dẫn");
		assert.equal(
			await prompts.nth(2).inputValue(),
			"Cận chi tiết máy pha cà phê",
		);
		await toggle.click();
		page.once("dialog", (d) => d.accept());
		await click("Bí ẩn");
		await click("Phân cảnh linh hoạt");
		await click("Đã có kịch bản");
		await page
			.locator("[data-sequence] summary")
			.filter({ hasText: "Hồ sơ series" })
			.click();
		await page.getByLabel("Dùng lại từ kênh").selectOption("sample");
		await page.getByRole("textbox", { name: /Tên series/ }).fill("Night shift");

		await button("+ Thêm nhân vật").press("Enter");
		await page.getByLabel("Tên nhân vật 2").fill("Lan");
		await page.getByLabel("Đặc điểm nhận diện 2").fill("tóc nâu ngắn");
		await page.getByLabel("Trang phục và phụ kiện 2").fill("áo khoác tím");
		const source = Array.from(
			{ length: 36 },
			(_, i) => "Đây là câu kể số " + (i + 1) + " trong câu chuyện.",
		).join("\n\n");
		await page.getByLabel("Lời kể đầy đủ").fill(source);
		await click("Chia nhanh trên máy");
		await page.getByText(/36 chương · 36 cảnh · 36 khung hình/).waitFor();
		await page
			.getByText("Chỉnh hình ảnh, chuyển động và thời lượng", { exact: true })
			.click();
		await click("Tách đôi shot");
		await page.getByText(/36 chương · 36 cảnh · 37 khung hình$/).waitFor();
		if (!(await button("Gộp với shot sau").isVisible()))
			await page
				.getByText("Chỉnh hình ảnh, chuyển động và thời lượng", { exact: true })
				.click();
		await click("Gộp với shot sau");
		if (
			!(await page
				.getByText("Nhân vật và bối cảnh", { exact: false })
				.first()
				.isVisible())
		)
			await page
				.getByText("Chỉnh hình ảnh, chuyển động và thời lượng", { exact: true })
				.click();
		await page
			.locator("summary")
			.filter({ hasText: "Nhân vật và bối cảnh" })
			.click();
		await click("Minh");
		await page.getByLabel("Bối cảnh riêng cho shot").fill("Hiên nhà cạnh sông");
		await click("Lưu phân cảnh");
		await page
			.locator("[data-sequence]")
			.getByText("Đã lưu bản 1", { exact: true })
			.waitFor();
		const first = await read();
		assert.equal(first.board.sequence.shots.length, 36);
		assert.equal(first.board.sequence.series.name, "Night shift");
		await page.getByText("Prompt ảnh · Shot 1", { exact: true }).click();
		assert.match(
			await page.getByLabel("Prompt ảnh hoàn chỉnh").inputValue(),
			/kính tròn bạc/,
		);

		assert.ok(
			first.board.sequence.shots.reduce((n, x) => n + x.durationMs, 0) > 60000,
		);
		assert.equal(
			(await post(url, { revision: 0, board: first.board })).status(),
			409,
		);
		const specific = await page
			.getByLabel("Prompt ảnh hoàn chỉnh")
			.inputValue();
		assert.match(specific, /Hiên nhà cạnh sông/);
		assert.doesNotMatch(specific, /áo khoác tím|Căn hộ nhỏ/);
		const unknown = structuredClone(first);
		unknown.board.sequence.shots[0].characters = [randomUUID()];
		assert.equal((await post(url, unknown)).status(), 422);
		await click("Không có người");
		assert.doesNotMatch(
			await page.getByLabel("Prompt ảnh hoàn chỉnh").inputValue(),
			/kính tròn bạc|áo khoác tím/,
		);
		await click("Lan");
		assert.match(
			await page.getByLabel("Prompt ảnh hoàn chỉnh").inputValue(),
			/áo khoác tím/,
		);
		await click("Minh");
		assert.match(
			await page.getByLabel("Prompt ảnh hoàn chỉnh").inputValue(),
			/kính tròn bạc/,
		);
		await click("Lan");
		const bad = structuredClone(first);
		bad.board.sequence.shots[0].narration = "Không phải lời kể";
		assert.equal((await post(url, bad)).status(), 422);
		const config = await (await page.request.get(models)).json();
		await page.route("**/studio-ai/models", (r) =>
			r.fulfill({
				json: { ...config, cloud: ["gemini:gemini-3.8-flash"], quotas: [] },
			}),
		);
		await page.reload();
		await button("Chia lại từ lời kể").waitFor();
		if (
			!(await page
				.getByText("Nhân vật và bối cảnh", { exact: false })
				.first()
				.isVisible())
		)
			await page
				.getByText("Chỉnh hình ảnh, chuyển động và thời lượng", { exact: true })
				.click();
		await page
			.locator("summary")
			.filter({ hasText: "Nhân vật và bối cảnh" })
			.click();
		assert.equal(await button("Minh").getAttribute("aria-pressed"), "true");
		assert.equal(await button("Lan").getAttribute("aria-pressed"), "false");
		assert.equal(
			await page.getByLabel("Bối cảnh riêng cho shot").inputValue(),
			"Hiên nhà cạnh sông",
		);
		await page.locator("summary").filter({ hasText: "Hồ sơ series" }).click();
		assert.equal(
			await page.getByLabel("Trang phục và phụ kiện 2").inputValue(),
			"áo khoác tím",
		);
		for (const width of [390, 820, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
			);
		}
		await click("Xem nhịp lời kể");
		await click("Tạm dừng");
		page.once("dialog", (d) => d.accept());
		await click("Chia lại từ lời kể");
		await page
			.locator("summary")
			.filter({ hasText: /Phong cách video/ })
			.click();
		assert.equal(await button("Bí ẩn").getAttribute("aria-pressed"), "true");
		const calls = [];
		await page.route("**/studio-ai", async (r) => {
			const cmd = r.request().postDataJSON();
			calls.push(cmd);
			assert.equal(cmd.mode, "sequence");
			assert.match(cmd.instruction, /manh mối/);
			assert.match(JSON.parse(cmd.text).production.motion, /Tiến nhẹ/);
			const { tokens, previous, series } = JSON.parse(cmd.text);
			assert.deepEqual(series, first.board.sequence.series);
			assert.equal(!!previous, calls.length > 1);
			const shots = [];
			for (let i = 0; i < tokens.length; i += 10)
				shots.push({
					through: Math.min(tokens.length, i + 10),
					chapter: "Chương một",
					scene: "Ở nhà",
					visual: "A room " + i,
					motion: "Push in",
				});
			if (calls.length === 2) shots.pop();
			await r.fulfill({
				json: {
					task: "creative",
					model: cmd.model,
					output: { mode: "sequence", shots },
				},
			});
		});
		const declined = new Promise((resolve) =>
			page.once("dialog", async (d) => {
				await d.dismiss();
				resolve();
			}),
		);
		await click("Phân cảnh bằng AI");
		await declined;
		assert.equal(calls.length, 0);
		page.on("dialog", (d) => d.accept());
		await click("Phân cảnh bằng AI");
		await page
			.locator("[data-sequence]")
			.getByText("Thiếu lời kể ở cuối đoạn.", { exact: true })
			.waitFor();
		await click("Lưu phân cảnh");
		await page
			.locator("[data-sequence]")
			.getByText("Đã lưu bản 2", { exact: true })
			.waitFor();
		await page.reload();
		await click("Tiếp tục phân cảnh bằng AI");
		await page.getByText("324/324 từ đã phân cảnh", { exact: true }).waitFor();
		await click("Lưu phân cảnh");
		await page
			.locator("[data-sequence]")
			.getByText("Đã lưu bản 3", { exact: true })
			.waitFor();
		const result = await read();
		assert.equal(
			result.board.sequence.shots.map((x) => x.narration).join(" "),
			source.replace(/\s+/g, " "),
		);
		assert.deepEqual(result.board.shots, first.board.shots);
		for (const channel of await db.channel.findMany({ where: w })) {
			const id = randomUUID();
			await db.plannedItem.create({
				data: { ...w, id, channelId: channel.id, version: 1 },
			});
			const library = await page.request.get(
				root + "/board/" + id + "/1/series",
			);
			assert.equal(library.status(), 200);
			assert.deepEqual(
				await library.json(),
				channel.id === item.channelId ? [first.board.sequence.series] : [],
			);
		}
		assert.equal(calls.length, 4);
		await click("Bản 60 giây");
		await button("Chỉnh chi tiết").waitFor();
		assert.deepEqual(errors, []);
		console.log(
			"PASS flexible sequence >60s, split, merge, responsive, auth, revision, incomplete AI, resume, no narration loss",
		);
	} else if (process.argv.includes("--board")) {
		const config = await (await page.request.get(models)).json();
		assert.equal(config.enabled, true);
		assert.equal(config.small, false);
		assert.deepEqual(config.cloud, []);
		assert(Object.values(config.defaults).every((x) => x === "manual"));
		for (const [task, model] of [
			["script", undefined],
			["script", "qwen3-1.7b"],
			["image", "LCM DreamShaper v7"],
			["voice", "Piper vais1000"],
			["script", "gemini:gemini-3.5-flash-lite"],
		]) {
			const result = await (
				await post(root, {
					...send,
					task,
					model,
					text: "Test API",
					consent: true,
				})
			).json();
			assert.equal(
				result.reason,
				"NEEDS_CONFIGURATION",
				JSON.stringify(result),
			);
		}
		assert.equal(
			(
				await post(models, {
					version: config.version,
					defaults: { ...config.defaults, script: "qwen3-1.7b" },
				})
			).status(),
			409,
		);
		assert.equal(
			await page
				.locator("option")
				.filter({ hasText: /qwen3|Piper|LCM DreamShaper/i })
				.count(),
			0,
		);
		console.log("PASS API-only, blocked local and unconfirmed providers");
		const url = root + "/board/" + item.id + "/1";
		assert.equal(
			(await page.request.get(url.replace(ws.id, randomUUID()))).status(),
			403,
		);
		page.on("dialog", (d) => d.accept());
		await click("Chỉnh chi tiết");
		const panel = page.getByRole("region", { name: "Bảng phân cảnh" });
		const shot = (i) =>
			panel
				.locator("summary")
				.filter({ hasText: new RegExp("^0" + i) })
				.first();
		const more = panel.getByText("Thông tin bổ sung và mẫu", {
			exact: true,
		});
		await panel.getByText("Viết lời cho cảnh này").click();
		const field = (name) =>
			name === "Lời đọc"
				? panel.getByRole("textbox", { name: /^Lời đọc/ })
				: panel.getByLabel(name, { exact: true });
		await field("Mục đích").fill("Đặt câu hỏi");
		await field("Lời đọc").fill("Bạn nhớ chiếc vali màu gì?");
		await field("Khung hình").fill("Yellow suitcase on blue tiles");
		const data = await page.evaluate(
			() => document.createElement("canvas").toDataURL().split(",")[1],
		);
		await panel.locator("input[type=file]").setInputFiles({
			name: "shot.png",
			mimeType: "image/png",
			buffer: Buffer.from(data, "base64"),
		});
		await panel.locator("input[type=range]").fill("70");
		await click("Khóa");

		assert(await field("Lời đọc").isDisabled());
		await click("Lưu phân cảnh");
		await page.getByText("Đã lưu bản 1", { exact: true }).waitFor();
		const first = await (await page.request.get(url)).json();
		const s = first.board.shots[0];
		assert.equal(s.crop, 70);
		assert.equal(
			(await (await page.request.get(url + "/image/" + s.chosen)).json()).data,
			data,
		);
		assert.equal((await post(url, { ...first, revision: 0 })).status(), 409);
		assert.equal(
			(
				await post(url, {
					...first,
					board: {
						...first.board,
						shots: [{ ...s, images: ["a".repeat(64)], chosen: undefined }],
					},
				})
			).status(),
			404,
		);
		assert(await button("Chuyển sang dựng").isDisabled());
		await click("Mở khóa");
		await field("Lời đọc").fill("Câu khác");
		await click("Lưu phân cảnh");
		await page.getByText("Đã lưu bản 2", { exact: true }).waitFor();
		await field("So sánh bản").selectOption("1");
		await click("Khôi phục bản 1");
		await page.getByText("Đã lưu bản 3", { exact: true }).waitFor();
		assert.equal(await field("Lời đọc").inputValue(), s.narration);
		const rows = Array.from({ length: 6 }, (_, i) => ({
			...s,
			id: randomUUID(),
			approved: true,
			narration: "Cảnh số " + (i + 1),
		}));
		const payload = { revision: 3, board: { ...first.board, shots: rows } };
		assert.deepEqual(
			(await Promise.all([post(url, payload), post(url, payload)]))
				.map((x) => x.status())
				.sort(),
			[200, 409],
		);
		await page.reload();
		await click("Chỉnh chi tiết");
		await panel.waitFor();
		await click("Chuyển sang dựng");
		await page.getByText(/Đã chuyển bản nháp/).waitFor();
		assert.equal(
			await button("Ảnh và Flow").getAttribute("aria-pressed"),
			"true",
		);
		await click("Kịch bản");
		await more.click();
		assert.deepEqual(errors, []);
		console.log(
			"PASS board roles, lock, original, crop, stale conflict, restore, concurrent append, apply",
		);
		if (process.argv.includes("--example")) {
			await click("Thử mẫu Hiệu ứng Mandela");
			assert(await button("Nạp 6 cảnh biên soạn sẵn").isDisabled());
			for (let i = 0; i < 6; i++) {
				await shot(i + 1).click();
				await button("Mở khóa").first().click();
				await button("Bỏ duyệt").first().click();
				await shot(i + 1).click();
			}
			for (const [name, title, phrase] of [
				["Bí ẩn", "Hai lời kể và một bức ảnh", "Minh cũng chọn màu đỏ"],
				["Kiến thức", "Khi nào gọi là hiệu ứng Mandela?", "Thử đổi đáp án"],
				[
					"Giải thích hiện tượng",
					"Hai ký ức có thật sự độc lập?",
					"lời gợi ý đến quá muộn",
				],
			]) {
				await click(name);
				const preview = page.getByText("Xem trước · " + title, { exact: true });
				await preview.click();
				await panel.getByText(phrase, { exact: false }).first().waitFor();
				await preview.click();
				await click("Nạp 6 cảnh biên soạn sẵn");
				await panel.getByText(/5\/5 có lời/).waitFor();
			}
			await click("AI tự chọn");
			await click("Nạp 6 cảnh biên soạn sẵn");
			await more.click();
			await panel.getByText(/5\/5 có lời/).waitFor();
			for (const width of [390, 820, 1440]) {
				for (const colorScheme of ["light", "dark"]) {
					await page.setViewportSize({ width, height: 900 });
					if (
						((await button("Chế độ tối").getAttribute("aria-pressed")) ===
							"true") !==
						(colorScheme === "dark")
					)
						await click("Chế độ tối");
					assert.equal(
						await page.evaluate(
							() => getComputedStyle(document.documentElement).colorScheme,
						),
						colorScheme,
					);
					await page.evaluate(() => document.fonts.ready);
					assert(
						await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
						String(width) + colorScheme,
					);
					await panel.screenshot({
						style: "header { visibility:hidden }",
						path: `.local/ai/board-${width}-${colorScheme}.png`,
					});
				}
			}
			await shot(2).focus();
			await page.keyboard.press("Enter");
			const narration = field("Lời đọc");
			const original = await narration.inputValue();
			await narration.fill("Đã sửa lời kể");
			await panel.getByText(/4\/5 có lời/).waitFor();
			await narration.fill(original);
			await panel.getByText(/5\/5 có lời/).waitFor();
			await shot(2).click();
			await click("Lưu phân cảnh");
			await page.getByText("Đã lưu bản 5", { exact: true }).waitFor();
			const sample = await (await page.request.get(url)).json();
			assert.equal(sample.board.shots.length, 6);
			assert.match(sample.board.shots[1].visual, /yellow suitcase/);
			assert.match(sample.board.shots[2].narration, /hiệu ứng Mandela/);
			assert.match(sample.board.shots[3].narration, /hồi tưởng/);
			assert.match(sample.board.shots[5].narration, /ảnh gốc/);
			console.log("PASS six editorial shots");
		}
		if (process.argv.includes("--prompt")) {
			const model = "gemini:gemini-3.5-flash-lite";
			const calls = [];
			const direction = {
				camera: "eye level",
				visual: "a yellow suitcase",
				motion: "Slow push in.",
				transition: "Cắt cảnh",
				sound: "Tiếng tàu",
			};
			const publication = {
				titles: ["Một", "Hai", "Ba!", "Bốn", "Năm"],
				tiktok: "Mẫu TikTok",
				facebook: "Mẫu Facebook",
				youtube: "Mẫu YouTube",
				pinned: "Câu hỏi ghim",
				thumbnail: "A yellow suitcase",
			};
			await page.route("**/studio-ai/models", (r) =>
				r.fulfill({
					json: {
						...config,
						cloud: [
							model,
							"gemini:gemini-3.8-flash",
							"gemini:gemini-3.6-flash",
						],
						quotas:
							calls.length < 3
								? []
								: [
										{
											model: "gemini:gemini-3.8-flash",
											paused: true,
											rpm: 5,
											tpm: 250000,
											rpd: 20,
											recent: 0,
											used: 0,
											reserved: 0,
										},
									],
						defaults: { ...config.defaults, script: model },
					},
				}),
			);
			await page.route("**/studio-ai", async (r) => {
				const cmd = r.request().postDataJSON();
				calls.push(cmd);
				if (cmd.task === "visual")
					return r.fulfill({
						json: {
							task: "visual",
							model: cmd.model,
							text: "A traveler lifts a yellow suitcase on the platform.",
						},
					});
				if (cmd.task === "motion")
					return r.fulfill({
						json: {
							task: "motion",
							text: "Slow camera pan across the platform",
							model: cmd.model,
						},
					});
				const mode = cmd.mode;
				const output =
					mode === "ideas"
						? {
								mode,
								ideas: publication.titles,
								recommended: 1,
								rationale: "Dễ hiểu",
							}
						: mode === "story"
							? {
									mode,
									continuity: "Always yellow",
									coverage: [
										{ point: "Định nghĩa", scene: 1, quote: "Ví dụ số 0" },
										{
											point: "Cơ chế",
											scene: 2,
											quote: "Không có trong lời đọc",
										},
										{ point: "Thực hành", scene: 0, quote: "" },
									],
									publication,
									shots: Array.from({ length: 6 }, (_, i) => ({
										...direction,
										purpose: "Giải thích",
										reveal: "Chi tiết",
										narration: "Ví dụ số " + i,
										visual: "Station " + i,
										check: "Minh họa",
									})),
								}
							: { mode, shots: [direction] };
				if (
					output.mode === "story" &&
					JSON.parse(cmd.text).direction?.includes("Bổ sung trọn")
				)
					output.coverage = output.coverage.map(({ point }, i) => ({
						point,
						scene: i + 1,
						quote: "Ví dụ số " + i,
					}));
				await r.fulfill({
					json: { task: "creative", model: cmd.model, output },
				});
			});
			await page.reload();
			await click("Chỉnh chi tiết");
			await panel.waitFor();
			await panel.getByLabel("Ý cần có").fill("Định nghĩa\nCơ chế\nThực hành");
			const dialog = page.getByRole("dialog", { name: "Duyệt prompt API" });
			await panel.getByLabel(/Dùng nội dung bài gốc/).check();
			const excerpt = panel.getByLabel("Trích đoạn bài gốc");
			assert.equal(await excerpt.inputValue(), "Cà phê phin tại nhà");
			await excerpt.fill("Trích đoạn thử nghiệm.");
			await click("Đề xuất 5 hướng kể");
			await dialog.getByRole("button", { name: "Xác nhận gửi API" }).waitFor();
			assert.match(await dialog.textContent(), /challenge/);
			await click("Quay lại");
			await page.getByText("Chưa gửi.", { exact: true }).waitFor();
			assert.equal(calls.length, 0);
			await click("Đề xuất 5 hướng kể");
			await click("Xác nhận gửi API");
			await page.getByText("AI đề xuất hướng 2", { exact: true }).waitFor();
			assert.equal(
				await panel
					.getByRole("textbox", { name: /^Hướng kể đã chọn/ })
					.inputValue(),
				"Mẫu biên soạn sẵn · Hai lời kể và một bức ảnh",
			);
			await click("Hai");
			await click("Viết phân cảnh");
			await click("Xác nhận gửi API");
			await page.getByText(/Gợi ý đăng bài từ bản AI/).waitFor();
			assert.equal(JSON.parse(calls[1].text).choice, "Hai");
			assert.equal(JSON.parse(calls[1].text).article, "Trích đoạn thử nghiệm.");
			assert.deepEqual(JSON.parse(calls[1].text).mustCover, [
				"Định nghĩa",
				"Cơ chế",
				"Thực hành",
			]);
			await panel.getByText(/1\/3 có lời/).waitFor();
			await panel.getByLabel("Cảnh cho Cơ chế").selectOption("1");
			await panel.getByText(/2\/3 có lời/).waitFor();
			await shot(2).click();
			await click("Viết lại hình và chuyển động");
			await click("Xác nhận gửi API");
			await page.getByText(/Đã tạo nháp/).waitFor();
			assert.equal(JSON.parse(calls[2].text).article, undefined);
			const context = JSON.parse(calls[2].text).context;
			assert.equal(context.previous.visual, "Station 0");
			assert.equal(context.next.visual, "Station 2");
			assert(calls.every((c) => c.consent));
			assert.deepEqual(
				calls.map((c) => c.model),
				[model, "gemini:gemini-3.8-flash", "gemini:gemini-3.6-flash"],
			);
			await click("Lưu phân cảnh");
			await page.getByText("Đã lưu bản 6", { exact: true }).waitFor();
			const result = (await (await page.request.get(url)).json()).board;
			await click("Viết phân cảnh");
			await dialog.getByRole("button", { name: "Xác nhận gửi API" }).waitFor();
			assert.match(await dialog.textContent(), /missingFromPreviousDraft/);
			await page.keyboard.press("Escape");
			await page.getByText("Chưa gửi.", { exact: true }).waitFor();
			assert.equal(calls.length, 3);
			assert.equal(
				await panel
					.locator("select option")
					.filter({ hasText: /gemini:|openai:|anthropic:/ })
					.count(),
				0,
			);
			assert.equal(result.shots[1].narration, "Ví dụ số 1");
			assert.equal(result.shots[1].visual, direction.visual);
			assert.equal(result.shots[1].origin.skill.model, calls[2].model);
			assert.equal(result.shots[0].origin.skill.model, calls[1].model);
			assert.equal(
				result.coverage.find((x) => x.point === "Cơ chế").id,
				result.shots[1].id,
			);
			assert.equal(result.publication.pinned, publication.pinned);
			assert.equal(
				result.shots[1].origin.system,
				providerInstruction(
					"gemini",
					creativePrompt(calls[2].instruction, false, 1),
					creativeSchema("shot", 1),
				),
			);
			const blank = {
				topic: "Cà phê sữa đá",
				skills: result.skills,
				audience: "",
				goal: "",
				choice: "",
				style: "",
				ideas: [],
				shots: [
					{
						id: randomUUID(),
						purpose: "",
						narration: "",
						visual: "",
						motion: "",
						transition: "",
						images: [],
						crop: 50,
						seconds: 10,
						verify: false,
						evidence: "",
						approved: false,
						locked: false,
					},
				],
			};
			assert.equal(
				(await post(url, { revision: 6, board: blank })).status(),
				200,
			);
			await page.reload();
			await button("Tạo kịch bản với AI →").waitFor();
			const reviewLayout = async (phase) => {
				for (const width of [1440, 820, 390]) {
					await page.setViewportSize({ width, height: 900 });
					for (const dark of [false, true]) {
						if (
							((await button("Chế độ tối").getAttribute("aria-pressed")) ===
								"true") !==
							dark
						)
							await click("Chế độ tối");
						await page.evaluate(() => window.scrollTo(0, 0));
						await page.evaluate(() => document.fonts.ready);
						assert(
							await panel.evaluate(
								(el) => el.scrollWidth <= el.clientWidth + 1,
							),
							phase + width,
						);
						await page.screenshot({
							path: ".local/ai/board-" + phase + width + dark + ".png",
						});
					}
				}
			};
			await reviewLayout("start");
			await click("Kể chuyện");
			await click("Tạo kịch bản với AI →");
			await dialog.waitFor();
			assert.equal(calls.length, 3);
			await click("Xác nhận gửi API");
			await button("Bổ sung ý thiếu").waitFor();
			assert.equal(calls.length, 4);
			assert.equal(calls[3].model, "gemini:gemini-3.6-flash");
			assert.equal(JSON.parse(calls[3].text).article, "Cà phê phin tại nhà");
			assert.match(JSON.parse(calls[3].text).direction, /nhân vật/);
			assert.match(calls[3].instruction, /biến cố/);
			assert.match(JSON.parse(calls[3].text).production.delivery, /Gần gũi/);
			await click("Hoàn tác bản AI");
			await click("Tạo kịch bản với AI →");
			await click("Xác nhận gửi API");
			await click("Bổ sung ý thiếu");
			await click("Xác nhận gửi API");
			const use = button("Duyệt và dùng 6 cảnh →");
			await use.waitFor();
			assert.equal(calls.length, 6);
			assert.deepEqual(JSON.parse(calls[5].text).missingFromPreviousDraft, [
				"Cơ chế",
				"Thực hành",
			]);
			assert(await use.isDisabled());
			await reviewLayout("review");
			await panel.getByLabel(/Tôi đã đối chiếu/).check();
			await page.evaluate(() => {
				window.jobs = [];
				window.addEventListener("message", ({ data: m }) => {
					if (m?.source !== "ns-flow-studio" || m.type !== "start") return;
					window.jobs.push(m);
					if (m.kind !== "image") return;
					const canvas = document.createElement("canvas");
					canvas.width = 360;
					canvas.height = 640;
					const ctx = canvas.getContext("2d");
					ctx.fillStyle = "hsl(" + m.slot * 50 + " 48% 40%)";
					ctx.fillRect(0, 0, 360, 640);
					ctx.fillStyle = "white";
					ctx.font = "48px sans-serif";
					ctx.fillText("Frame " + m.slot, 80, 190);
					window.postMessage(
						{
							source: "ns-flow-extension",
							type: "picture",
							id: m.id,
							data: canvas.toDataURL().split(",")[1],
						},
						location.origin,
					);
				});
				window.postMessage(
					{
						source: "ns-flow-extension",
						type: "ready",
						images: true,
						autoImages: true,
						creditImages: true,
					},
					location.origin,
				);
			});
			const opt = page.getByLabel(/Tự tạo ảnh khi duyệt kịch bản/);
			assert.equal(await opt.isChecked(), false);
			await opt.check();
			assert.deepEqual(await page.evaluate(() => window.jobs), []);
			await use.click();
			await page.getByText(/Đã chuyển bản nháp/).waitFor();
			assert.equal(
				await button("Ảnh và Flow").getAttribute("aria-pressed"),
				"true",
			);
			await page.getByText(/Đã xử lý các cảnh có mô tả/).waitFor();
			const jobs = await page.evaluate(() => window.jobs);
			assert.deepEqual(
				jobs.map((x) => x.slot),
				[0, 1, 2, 3, 4, 5],
			);
			assert(
				jobs.every(
					(x) =>
						x.kind === "image" &&
						x.batch === jobs[0].batch &&
						x.prompt.includes("9:16") &&
						x.prompt.includes("Scene " + (x.slot + 1) + "/6") &&
						!x.prompt.includes("Now: ") &&
						!x.image,
				),
			);
			assert.equal(new Set(jobs.map((x) => x.id)).size, 6);
			for (let i = 1; i <= 6; i++) {
				await click("Cảnh " + i);
				await page
					.getByText("Ảnh đã chọn · flow-canh-" + i + ".png", { exact: true })
					.waitFor();
			}
			await click("Cảnh 1");
			assert.equal(await page.evaluate(() => window.jobs.length), 6);
			const gallery = page.getByRole("region", { name: "Duyệt ảnh phân cảnh" });
			const frames = gallery.locator("img");
			assert.equal(await frames.count(), 6);
			await frames.evaluateAll((imgs) =>
				Promise.all(imgs.map((img) => img.decode())),
			);
			assert.equal(
				await frames.evaluateAll(
					(imgs) => new Set(imgs.map((img) => img.src)).size,
				),
				6,
			);
			const before = await frames.evaluateAll((imgs) =>
				imgs.map((img) => img.src),
			);
			for (const width of [390, 820, 1440]) {
				await page.setViewportSize({ width, height: 900 });
				assert(
					await gallery.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
				);
				await gallery.screenshot({
					path: ".local/ai/board-review-gallery-" + width + ".png",
				});
			}
			const share = page.getByLabel(/Gửi kèm lời đọc cảnh trước/);
			await click("Cảnh 2");
			await share.check();
			await page
				.getByText("Xem prompt ảnh gửi sang Flow", { exact: true })
				.click();
			const previewText = page.locator(".flow-controls details[open] p");
			assert.match(
				await previewText.innerText(),
				/Now: .+\nPrior, off camera: .+/,
			);
			await share.uncheck();
			assert.doesNotMatch(
				await previewText.innerText(),
				/Now: |Prior, off camera:/,
			);
			await click("Cảnh 1");
			await click("Chỉnh ảnh cảnh 1");
			const editor = page.getByRole("dialog", { name: "Chỉnh ảnh cảnh 1" });
			await editor.getByRole("slider", { name: /Thu phóng/ }).press("End");
			await editor.getByRole("slider", { name: /Vị trí ngang/ }).press("Home");
			await click("Dùng ảnh này");
			await editor.waitFor({ state: "hidden" });
			const after = await frames.evaluateAll((imgs) =>
				imgs.map((img) => img.src),
			);
			assert.notEqual(after[0], before[0]);
			assert.deepEqual(after.slice(1), before.slice(1));
			await click("Hoàn tác chỉnh ảnh");
			assert.deepEqual(
				await frames.evaluateAll((imgs) => imgs.map((img) => img.src)),
				before,
			);
			await click("Tạo lại ảnh cảnh 1 với Flow · 0 credit");
			await page.getByAltText("Ảnh trả về từ Google Flow").waitFor();
			await click("Giữ ảnh cũ");
			assert.deepEqual(
				await frames.evaluateAll((imgs) => imgs.map((img) => img.src)),
				before,
			);
			await click("Dùng bộ ảnh này → Tạo video");
			await button("Tạo video cảnh 1 với Flow").waitFor();
			assert.deepEqual(
				await page.evaluate(() =>
					window.jobs.slice(6).map((j) => [j.kind, j.slot]),
				),
				[["image", 0]],
			);
			await click("Quay lại duyệt ảnh");
			console.log(
				"PASS gallery, zoom, undo, selective regeneration, keep original and review before video",
			);
			console.log("PASS opt-in auto image queue, six slots, no auto video");
			const saved = (await (await page.request.get(url)).json()).board;
			assert.equal(saved.shots.length, 6);
			assert(
				saved.shots.every(
					(x) => x.approved && x.evidence.includes("bài gốc v1"),
				),
			);
			page.removeAllListeners("dialog");
			const decide = async (d) =>
				d.message().startsWith("Gửi nội dung") ? d.dismiss() : d.accept();
			page.on("dialog", decide);
			await page.getByText("Chuyển động cảnh 1", { exact: true }).click();
			await click("Viết chuyển động");
			await page.getByText("Chưa gửi nội dung.", { exact: true }).waitFor();
			assert.equal(calls.length, 6);
			page.off("dialog", decide);
			page.on("dialog", (d) => d.accept());
			await click("Viết chuyển động");
			await page.waitForFunction(() =>
				Array.from(document.querySelectorAll("textarea")).some(
					(el) => el.value === "Slow camera pan across the platform",
				),
			);
			assert.equal(calls.length, 7);
			assert.equal(calls[6].consent, true);
			assert.equal(calls[6].model, "gemini:gemini-3.6-flash");
			console.log(
				"PASS automatic motion route and cancellation before cloud request",
			);
			console.log(
				"PASS director, consent, undo, gaps, review, save, transfer and responsive layouts",
			);
			const full = page.getByLabel("Chi tiết ảnh Flow cảnh 1");
			const long =
				"A yellow suitcase rests by the train. ".repeat(6) + "Blue umbrella.";
			await full.fill(long);
			assert.equal(await full.inputValue(), long);
			await page
				.getByText("Mô tả ảnh bằng AI · Cảnh 1", { exact: true })
				.click();
			await click("Viết lại mô tả ảnh");
			await page.waitForFunction(() =>
				Array.from(document.querySelectorAll("textarea")).some(
					(el) =>
						el.value === "A traveler lifts a yellow suitcase on the platform.",
				),
			);
			assert.equal(
				await full.inputValue(),
				"A traveler lifts a yellow suitcase on the platform.",
			);
			assert.match(calls.at(-1).text, /Next line: .+/);
			console.log("PASS full visual rewrite without stale suffix");
			await page.route("**/studio-ai/providers", (r) =>
				r.fulfill({
					json: {
						vault: true,
						used: 0,
						limit: 100,
						tokens: 0,
						cost: 0,
						providers: [
							{
								provider: "openai",
								revision: 1,
								saved: true,
								checkedAt: new Date().toISOString(),
								models: [
									"openai:gpt-5.4",
									"openai:gpt-5.4-mini",
									"openai:gpt-5.4-nano",
								],
								available: [],
							},
						],
					},
				}),
			);
			await page.goto(APP_BASE_URL + "/workspaces/" + ws.id + "/ai");
			await page.getByText("Phân công trong Video Studio").waitFor();
			assert.equal(
				await page
					.getByText("Đã tìm thấy · Khóa theo FREE_ONLY", { exact: true })
					.count(),
				3,
			);
			console.log("PASS OpenAI assignments and FREE_ONLY lock indicators");
			assert.deepEqual(errors, []);
			console.log(
				"PASS prompt preview, cancel, five ideas, recommendation, story, adjacent visuals, single shot and persisted copy",
			);
		}
	} else if (process.argv.includes("--cli-settings")) {
		const origin = "https://localhost:44409";
		await page.route(origin + "/**", async (route) => {
			const target = new URL(route.request().url());
			const url = APP_BASE_URL + target.pathname + target.search;
			const response = await route.fetch({ url });
			await route.fulfill({ response });
		});
		await page.route(API_BASE_URL + "/**", async (route) => {
			const request = route.request();
			const response = await page.request.fetch(request.url(), {
				method: request.method(),
				headers: {
					origin: APP_BASE_URL,
					"X-NextSocial": "1",
					"Content-Type":
						request.headers()["content-type"] ?? "application/json",
				},
				data: request.postDataBuffer() ?? undefined,
			});
			await route.fulfill({
				response,
				headers: {
					...response.headers(),
					"access-control-allow-origin": origin,
					"access-control-allow-credentials": "true",
				},
			});
		});

		const endpoint = "https://localhost:44411/api/v1/cli/" + ws.id;
		const cookies = await page.context().cookies(endpoint);
		const session = cookies.find((c) => c.name === "nextsocial_session");
		assert.ok(session?.httpOnly && session.path === "/api/v1");
		const actions = [];
		await page.route("https://localhost:44411/**", async (route) => {
			const request = route.request();
			if (request.url() !== endpoint) return route.fulfill({ status: 401 });
			const cookie = await request.headerValue("cookie");
			if (!cookie?.includes("nextsocial_session=" + session.value))
				return route.fulfill({ status: 401 });
			const response = await fetch(
				API_BASE_URL + "/api/v1/workspaces/" + ws.id,
				{ headers: { cookie } },
			);
			if (!response.ok || (await response.json()).role !== "OWNER")
				return route.fulfill({ status: 403 });
			const body = route.request().postDataJSON();
			actions.push(body);
			return route.fulfill({
				json: {
					time: Date.now(),
					rows: [
						{
							id: "codex",
							name: "Codex",
							available: true,
							status: "Đã đăng nhập",
							limits: [{ label: "Tuần", left: 94, reset: Date.now() }],
						},
					],
				},
			});
		});
		await page.goto(origin + "/workspaces/" + ws.id + "/ai?tab=cli");
		await page.getByText(/Còn 94%/).waitFor();
		for (const width of [375, 768, 1366]) {
			await page.setViewportSize({ width, height: 780 });
			for (const colorScheme of ["light", "dark"]) {
				await page.emulateMedia({ colorScheme });
				assert.ok(
					await page
						.locator(".cli-settings")
						.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
				);
			}
		}
		page.once("dialog", (d) => d.dismiss());
		await click("Đổi tài khoản");
		assert.ok(actions.every((a) => !a.login));
		page.once("dialog", (d) => d.accept());
		await button("Đổi tài khoản").press("Enter");
		await page.getByText(/Đã mở trình đăng nhập/).waitFor();
		assert.deepEqual(
			actions.filter((a) => a.login),
			[{ login: "codex" }],
		);
		await click("Kiểm tra lại");
		await page.getByText(/Còn 94%/).waitFor();
		console.log(
			"PASS CLI settings, mock login, cancel, keyboard, refresh, responsive",
		);
	} else if (process.argv.includes("--flow-cli")) {
		// Mirror the test deployment at the local HTTPS origin. Never hit the real bridge.
		const origin = "https://localhost:44409";
		const calls = [];
		const dynamicTep = process.argv.includes("--tep-dynamic");
		const mixedTep = process.argv.includes("--tep-mixed");
		const flowTep = process.argv.includes("--tep-flow");
		const tep = flowTep || mixedTep || process.argv.includes("--tep");
		const curious = tep || process.argv.includes("--curious");
		const gallery = curious || process.argv.includes("--gallery");
		const stale = process.argv.includes("--stale-shot");
		const sync = process.argv.includes("--reference-voice");
		let changed = false;
		const boardUrl = root + "/board/" + item.id + "/1";
		const files = process.argv.includes("--flow-files");
		const image = await page.evaluate(() => {
			const c = document.createElement("canvas");
			c.width = 360;
			c.height = 640;
			return c.toDataURL().split(",")[1];
		});
		await page.route("https://localhost:44410/**", async (route) => {
			const input = route.request().postDataJSON();
			if (input.check)
				return route.fulfill({
					body: "gflow-2",
					headers:
						curious || sync || process.argv.includes("--omni")
							? {
									"X-Flow-Batch": "1",
									"X-Flow-Omni": "360p-v1",
									"X-Flow-Video-Batch": "1",
									"Access-Control-Expose-Headers":
										"X-Flow-Batch, X-Flow-Omni, X-Flow-Video-Batch",
								}
							: {},
				});
			if (input.closeVideo) return route.fulfill({ status: 204 });
			calls.push(input);
			if (flowTep && input.kind === "video")
				return route.fulfill({ status: 422, body: "PRICE" });
			if (curious && input.kind === "character")
				return route.fulfill({ body: "REGISTERED" });
			if (curious)
				return route.fulfill({
					body: Buffer.from(image, "base64"),
					contentType: "image/png",
				});
			if (gallery) {
				if (input.kind === "video") {
					const order = calls.filter((c) => c.kind === "video").length;
					if (order === 6 && process.argv.includes("--omni"))
						return route.fulfill({ status: 422, body: "UPLOAD_CONSENT" });
					if (order === 1 || order === 4 || order === 6)
						return route.fulfill({ status: 422, body: "PRICE" });
					if (order === 3) await click("Dừng sau clip này");
					return route.fulfill({
						body: await readFile(".local/g03-2912/g04.mp4"),
						contentType: "video/mp4",
					});
				}
				if (stale && !changed) {
					const other = await (await page.request.get(boardUrl)).json();
					other.board.sequence.shots[0].visual = "Updated from another tab";
					assert.equal((await post(boardUrl, other)).status(), 200);
					changed = true;
					return route.fulfill({ body: Buffer.from(image, "base64") });
				}
				if (calls.length === 1) await click("Dừng sau ảnh này");
				if (calls.length === 3 && process.argv.includes("--flow-quota"))
					return route.fulfill({
						status: 429,
						body: "MODEL_QUOTA|" + new Date(Date.now() + 3600000).toISOString(),
					});
				if (calls.length === 3)
					return route.fulfill({ status: 422, body: "PRICE" });
				const png = files
					? await readFile(
							".local/g03-2912/scene-" +
								(((calls.length - 1) % 6) + 1) +
								".png",
						)
					: Buffer.from(
							await page.evaluate((n) => {
								const c = document.createElement("canvas");
								c.width = 360;
								c.height = 640;
								const ctx = c.getContext("2d");
								ctx.fillStyle = "hsl(" + n * 31 + " 55% 45%)";
								ctx.fillRect(0, 0, c.width, c.height);
								return c.toDataURL().split(",")[1];
							}, calls.length),
							"base64",
						);
				return route.fulfill({ body: png });
			}
			if (files && input.kind === "image")
				return route.fulfill({
					body: await readFile(
						".local/g03-2912/scene-" + (input.slot + 1) + ".png",
					),
				});
			if (files && calls.length === 8)
				return route.fulfill({
					body: await readFile(".local/g03-2912/g04.mp4"),
				});
			if (input.kind === "image")
				return route.fulfill({ body: Buffer.from(image, "base64") });
			return route.fulfill({ status: 422, body: "PRICE" });
		});
		await page.route(origin + "/**", async (route) => {
			const target = new URL(route.request().url());
			const url = APP_BASE_URL + target.pathname + target.search;
			const response = await route.fetch({ url });
			await route.fulfill({ response });
		});
		await page.route(API_BASE_URL + "/**", async (route) => {
			const request = route.request();
			const response = await page.request.fetch(request.url(), {
				method: request.method(),
				headers: {
					origin: APP_BASE_URL,
					"X-NextSocial": "1",
					"Content-Type":
						request.headers()["content-type"] ?? "application/json",
				},
				data: request.postDataBuffer() ?? undefined,
			});
			await route.fulfill({
				response,
				headers: {
					...response.headers(),
					"access-control-allow-origin": origin,
					"access-control-allow-credentials": "true",
				},
			});
		});
		await page.goto(page.url().replace(APP_BASE_URL, origin));
		const inspectStudio = async (step) => {
			if (!process.argv.includes("--studio-layout")) return;
			await mkdir(".local/studio-ui", { recursive: true });
			for (const [width, height] of [
				[390, 844],
				[820, 1000],
				[1440, 960],
			]) {
				await page.setViewportSize({ width, height });
				for (const theme of ["dark", "light"]) {
					await page.evaluate((t) => {
						document.documentElement.dataset.theme = t;
						window.scrollTo(0, 0);
					}, theme);
					await page.waitForTimeout(150);
					await page.screenshot({
						path: `.local/studio-ui/${step}-${width}-${theme}.png`,
						fullPage: true,
					});
					assert.ok(
						await page.evaluate(
							() => document.documentElement.scrollWidth <= innerWidth,
						),
						step + " overflow " + width,
					);
				}
			}
		};
		if (flowTep) {
			await click("Phân cảnh linh hoạt");
			await click("Hoạt hình 2D · Nhân vật khám phá");
			await click("Dùng mẫu Tép có sẵn");
			page.once("dialog", (d) => d.accept());
			await click("Thử 10 cảnh 2D · Cốc nước đá");
			const source = page.getByLabel("Nguồn hoạt hình Tép");
			await source.selectOption("flow");
			assert.equal(await page.getByAltText("Gợi ý 2D").count(), 0);
			const create = "Tạo bằng Flow · 10 ảnh còn thiếu";
			page.once("dialog", (d) => d.dismiss());
			await click(create);
			assert.equal(calls.length, 0);
			await source.selectOption("library");
			await button("Dùng 10 clip 2D · 0 credit").waitFor();
			await source.selectOption("flow");
			page.on("dialog", (d) => d.accept());
			await click(create);
			await button("Ảnh phân cảnh · 10/10").waitFor({ timeout: 60000 });
			assert.equal(calls.length, 10);
			for (const [i, c] of calls.entries()) {
				assert.equal(c.kind, "image");
				assert.equal(c.limit, 0);
				assert.equal(Boolean(c.reference), i !== 6 && i !== 7);
			}
			const saved = await (await page.request.get(boardUrl)).json();
			assert.ok(
				saved.board.sequence.shots.every(
					(s) => s.image && !s.image.approved && !s.image.clipDigest,
				),
			);
			await click("Trang trước");
			await click("Duyệt ảnh đã tạo trên trang này");
			await click("Tạo 8 clip còn thiếu · 0 credit");
			await page
				.getByText("Flow chưa xác nhận giá trong giới hạn. Đã dừng.", {
					exact: true,
				})
				.first()
				.waitFor();
			assert.equal(calls.length, 11);
			assert.equal(calls[10].kind, "video");
			assert.equal(calls[10].limit, 0);
			assert.match(calls[10].prompt, /wet glass/);
			assert.deepEqual(errors, []);
			console.log(
				"PASS Tép Flow-only: 10 photos, two diagrams, zero cap, stop on price",
			);
		} else if (mixedTep) {
			await click("Phân cảnh linh hoạt");
			await click("Hoạt hình 2D · Nhân vật khám phá");
			await click("Dùng mẫu Tép có sẵn");
			await button("Gỡ ảnh mẫu").waitFor();
			await click("Đã có kịch bản");
			await page
				.getByLabel("Lời kể đầy đủ")
				.fill("Tép thắc mắc vì sao mây bay?\n\nMột đám mây nhỏ trên bầu trời.");
			await click("Chia nhanh trên máy");
			await click("Ảnh phân cảnh · 0/2");
			await page.getByAltText("Gợi ý 2D").waitFor({ timeout: 5000 });
			page.on("dialog", (d) => d.accept());
			await page.getByLabel("Nguồn hoạt hình Tép").selectOption("library");
			await click("Dùng 1 clip 2D · 0 credit");
			await button("Ảnh phân cảnh · 1/2").waitFor({ timeout: 30000 });
			assert.equal(calls.length, 0);
			await click("Tạo bằng Flow · 1 ảnh còn thiếu");
			await button("Ảnh phân cảnh · 2/2").waitFor({ timeout: 15000 });
			const result = await (await page.request.get(boardUrl)).json();
			const shots = result.board.sequence.shots;
			assert.ok(shots[0].image.clipDigest);
			assert.equal(shots[1].image.clipDigest, undefined);
			assert.equal(calls.length, 1);
			assert.equal(calls[0].reference, undefined);
			assert.match(calls[0].prompt, /đám mây/);
			assert.deepEqual(errors, []);
			console.log("PASS mixed Tép + Flow, only one uncovered insert sent");
		} else if (tep) {
			await click("Phân cảnh linh hoạt");
			await click("Hoạt hình 2D · Nhân vật khám phá");
			await click("Dùng mẫu Tép có sẵn");
			page.once("dialog", (d) => d.accept());
			await click("Thử 10 cảnh 2D · Cốc nước đá");
			const readBoard = async () => (await page.request.get(boardUrl)).json();
			assert.equal(await page.getByAltText("Gợi ý 2D").count(), 8);
			const viet = dynamicTep && process.argv.includes("--tep-vietnamese");
			let first;
			if (viet) {
				const saveDraft = page.waitForResponse(
					(r) => r.url() === boardUrl && r.request().method() === "POST",
				);
				await click("Lưu phân cảnh");
				assert.ok((await saveDraft).ok());
				const draft = await readBoard();
				const lines = JSON.parse(
					await readFile("reference/curious-character/dew/lines.json", "utf8"),
				);
				for (const [i, shot] of draft.board.sequence.shots.entries()) {
					assert.equal(shot.narration, lines[i].join(" "));
					const pcm = execFileSync("ffmpeg", [
						"-v",
						"error",
						"-i",
						".local/tep-test/vi/s" + i + ".wav",
						"-af",
						"aresample=16000,apad=pad_len=3200",
						"-ar",
						"16000",
						"-ac",
						"1",
						"-f",
						"s16le",
						"pipe:1",
					]);
					const res = await post(boardUrl + "/voice", {
						data: pcm.toString("base64"),
					});
					assert.ok(res.ok());
					const voice = await res.json();
					assert.ok(voice.durationMs <= 10000);
					shot.voiceDigest = voice.digest;
					shot.durationMs = voice.durationMs;
				}
				assert.equal((await post(boardUrl, draft)).status(), 200);
				await page.reload();
				await click("Ảnh phân cảnh · 0/10");
			}
			if (dynamicTep) {
				page.on("dialog", (d) => d.accept());
				await page.getByText("Chọn động tác Tép cho khung này").click();
				await inspectStudio("tep-dynamic");
				await click("Dựng 10 cảnh Tép trên máy");
				await button("Ảnh phân cảnh · 10/10")
					.or(
						page
							.getByRole("status")
							.filter({
								hasText:
									/lỗi|không thể|không hỗ trợ|không khớp|chưa hỗ trợ|không hợp lệ/i,
							})
							.first(),
					)
					.first()
					.waitFor({ timeout: 240000 });
				if (!(await button("Ảnh phân cảnh · 10/10").isVisible()))
					throw Error(await page.getByRole("status").first().innerText());
			} else {
				await page.getByLabel("Nguồn hoạt hình Tép").selectOption("library");
				await button("Dùng 10 clip 2D · 0 credit").waitFor({ timeout: 6000 });
				page.once("dialog", (d) => d.dismiss());
				await click("Dùng 10 clip 2D · 0 credit");
				assert.equal(calls.length, 0);
				await page
					.getByText("Chọn clip 2D cho khung này", { exact: true })
					.click();
				await page.getByLabel("Mẫu chuyển động Tép").selectOption("10");
				await inspectStudio("tep");
				page.on("dialog", (d) => d.accept());
				await click("Dùng clip này");
				await button("Dùng 9 clip 2D · 0 credit").waitFor({ timeout: 30000 });
				first = (await readBoard()).board.sequence.shots[0].image;
				assert.ok(first.clipDigest && !first.approved);
				const other = await context.newPage();
				await other.route("https://localhost:44410/**", (r) => r.abort());
				other.on("dialog", (dialog) => dialog.accept());
				await other.goto(page.url().replace(origin, APP_BASE_URL));
				await other
					.getByRole("button", { name: "Ảnh phân cảnh · 1/10" })
					.click();
				await other.getByLabel("Nguồn hoạt hình Tép").selectOption("library");
				const staleBatch = other.getByRole("button", {
					name: "Dùng 9 clip 2D · 0 credit",
				});
				await staleBatch.waitFor();
				let uploads = 0;
				context.on("request", (req) => {
					if (req.url() === boardUrl + "/clip" && req.method() === "POST")
						uploads++;
				});
				// Hold the first real upload until the stop request is registered.
				await page.route(
					boardUrl + "/clip",
					async (route) => {
						await click("Dừng sau clip này");
						await route.fallback();
					},
					{ times: 1 },
				);
				await click("Dùng 9 clip 2D · 0 credit");
				await button("Dùng 8 clip 2D · 0 credit").waitFor({ timeout: 30000 });
				const paused = await readBoard();
				await staleBatch.click();
				await other
					.getByText(/đã đổi ở nơi khác/)
					.first()
					.waitFor();
				await other.close();
				assert.equal(uploads, 1);
				assert.deepEqual(await readBoard(), paused);
				await click("Dùng 8 clip 2D · 0 credit");
				await button("Ảnh phân cảnh · 10/10").waitFor({ timeout: 100000 });
				assert.equal(uploads, 9);
			}
			const done = await readBoard();
			if (first) assert.deepEqual(done.board.sequence.shots[0].image, first);

			assert.ok(
				done.board.sequence.shots.every(
					(s) => s.image?.clipDigest && !s.image.approved,
				),
			);
			assert.equal(calls.length, 0);
			console.log("PASS local Tép custom, batch, 10 clips, no external calls");
			await click("Duyệt ảnh đã tạo trên trang này");
			await click("Trang sau");
			await click("Duyệt ảnh đã tạo trên trang này");
			const save = page.waitForResponse(
				(r) => r.url() === boardUrl && r.request().method() === "POST",
			);
			await click("Lưu phân cảnh");
			assert.ok((await save).ok());
			const voiced = process.argv.includes("--tep-voice");
			if (voiced) {
				const saved = await readBoard();
				const sequence = saved.board.sequence;
				const lead = sequence.shots[0];
				const pcm = execFileSync("ffmpeg", [
					"-v",
					"error",
					"-i",
					".local/tep-voice.wav",
					"-af",
					"apad",
					"-t",
					String(lead.durationMs / 1000),
					"-ar",
					"16000",
					"-ac",
					"1",
					"-f",
					"s16le",
					"pipe:1",
				]);
				const response = await post(boardUrl + "/voice", {
					data: pcm.toString("base64"),
				});
				assert.ok(response.ok());
				const voice = await response.json();
				assert.equal(voice.durationMs, lead.durationMs);
				lead.voiceDigest = voice.digest;
				lead.narration = "Is the glass leaking? Look closely.";
				sequence.source = sequence.shots.map((s) => s.narration).join(" ");
				assert.equal((await post(boardUrl, saved)).status(), 200);
			}
			await page.reload();
			await click("Ảnh phân cảnh · 10/10");
			await click("Xuất MP4");
			const file = page.getByRole("link", { name: "Tải MP4 dọc" });
			await file.or(button("Dựng lại MP4")).waitFor({ timeout: 120000 });
			assert.ok(await file.isVisible());
			await click("Xem trước MP4");
			await page.waitForFunction(
				(seconds) => {
					const v = document.querySelector(
						'video[aria-label="Bản MP4 đã ghép"]',
					);
					return (
						v?.videoWidth === 720 &&
						v.videoHeight === 1280 &&
						Math.abs(v.duration - seconds) < 0.05
					);
				},
				done.board.sequence.shots.reduce((sum, s) => sum + s.durationMs, 0) /
					1000,
				{ timeout: 10000 },
			);
			assert.deepEqual(errors, []);
			assert.equal(calls.length, 0);
			const movie = await page.request.get(await file.getAttribute("href"));
			assert.ok(movie.ok());
			await mkdir(".local/tep-test", { recursive: true });
			const karaokeTep = viet && process.argv.includes("--tep-karaoke");
			const output = karaokeTep
				? ".local/tep-test/tep-karaoke.mp4"
				: viet
					? ".local/tep-test/tep-vi.mp4"
					: dynamicTep
						? ".local/tep-test/tep-dynamic.mp4"
						: voiced
							? ".local/tep-test/docker-voice.mp4"
							: ".local/tep-test/docker.mp4";
			await writeFile(output, await movie.body());
			if (viet) {
				const { verifyVietnamese } = await import("./tep-verify.mjs");
				verifyVietnamese(output, karaokeTep);
			} else if (voiced) {
				const samples = execFileSync("ffmpeg", [
					"-v",
					"error",
					"-i",
					output,
					"-t",
					"2",
					"-ar",
					"16000",
					"-ac",
					"1",
					"-f",
					"s16le",
					"pipe:1",
				]);
				assert.ok(samples.some((b) => b !== 0));
			}
			console.log(
				dynamicTep
					? "PASS local Tép dynamic, review, reload, MP4"
					: "PASS local Tép stop, stale tab, resume, review, reload, MP4",
				output,
			);
		} else if (curious) {
			await click("Phân cảnh linh hoạt");
			await click("Hoạt hình 2D · Nhân vật khám phá");
			await click("Dùng mẫu Tép có sẵn");
			await button("Gỡ ảnh mẫu").waitFor({ timeout: 5000 });
			assert.equal(calls.length, 0);
			await click("Gỡ ảnh mẫu");
			await page
				.getByLabel("Ý tưởng tạo mẫu mới")
				.fill("Rái cá nhỏ đội mũ cam");
			page.once("dialog", (d) => d.accept());
			await click("Tạo 4 mẫu bằng Flow");
			await button("Chọn mẫu 4").waitFor({ timeout: 8000 });
			assert.equal(calls.length, 4);
			assert.ok(
				calls.every(
					(c, i) =>
						c.kind === "image" &&
						c.prompt.includes("Rái cá") &&
						c.limit === 0 &&
						c.batch === calls[0].batch &&
						c.last === (i === 3),
				),
			);
			await inspectStudio("curious");
			const uploaded = page.waitForResponse(
				(r) =>
					r.url() === boardUrl + "/image" && r.request().method() === "POST",
			);
			await click("Chọn mẫu 2");
			assert.ok((await uploaded).ok());
			await button("Gỡ ảnh mẫu").waitFor({ timeout: 5000 });
			const saved = page.waitForResponse(
				(r) => r.url() === boardUrl && r.request().method() === "POST",
				{ timeout: 8000 },
			);
			await click("Lưu hồ sơ cùng phân cảnh");
			assert.ok((await saved).ok());
			const result = await (await page.request.get(boardUrl)).json();
			const series = result.board.sequence.series;
			assert.equal(series.curious, true);
			assert.match(series.characters[0].portrait, /^[0-9a-f]{64}$/);
			assert.equal(series.characters[0].appearance, "Rái cá nhỏ đội mũ cam");
			const digest = series.characters[0].portrait;
			const portrait = await (
				await page.request.get(boardUrl + "/image/" + digest)
			).json();
			for (const channel of await db.channel.findMany({ where: w })) {
				const id = randomUUID();
				await db.plannedItem.create({
					data: { ...w, id, channelId: channel.id, version: 1 },
				});
				const path = root + "/board/" + id + "/1";
				const same = channel.id === item.channelId;
				assert.equal(
					(await page.request.get(path + "/image/" + digest)).status(),
					same ? 200 : 404,
				);
				assert.equal(
					(await post(path, { board: result.board, revision: 0 })).status(),
					same ? 200 : 404,
				);
				assert.equal(
					await db.boardImage.count({ where: { ...w, itemId: id, digest } }),
					same ? 1 : 0,
				);
			}
			page.once("dialog", (d) => d.dismiss());
			await click("Lưu vào Flow Characters");
			assert.equal(calls.length, 4);
			page.on("dialog", (d) => d.accept());
			await click("Lưu vào Flow Characters");
			await page
				.getByText(/Đã lưu trong dự án NextSocial/)
				.waitFor({ timeout: 5000 });
			assert.equal(calls[4].image, portrait.data);
			assert.equal(calls[4].confirmed, true);
			await click("Đã có kịch bản");
			await page
				.getByLabel("Lời kể đầy đủ")
				.fill("Tép thử nhảy qua vũng nước.\n\nMột giọt nước rơi.");
			await click("Chia nhanh trên máy");
			await click("Ảnh phân cảnh · 0/2");
			await click("Tạo 2 ảnh còn thiếu · 0 credit");
			await button("Ảnh phân cảnh · 2/2").waitFor({ timeout: 9000 });
			assert.equal(calls[5].reference, portrait.data);
			assert.equal(calls[6].reference, undefined);
			assert.match(calls[6].prompt, /No mascot/);
			assert.deepEqual(errors, []);
			console.log("PASS Curious Character: batch, choose, save and reload");
		} else if (gallery) {
			await click("Phân cảnh linh hoạt");
			await click("Đã có kịch bản");
			await page
				.getByLabel("Lời kể đầy đủ")
				.fill(
					Array.from(
						{ length: 9 },
						(_, i) => "Pha cà phê lần " + (i + 1) + ".",
					).join("\n\n"),
				);
			await click("Chia nhanh trên máy");
			await click("Ảnh phân cảnh · 0/9");
			page.once("dialog", (d) => d.dismiss());
			await click("Tạo 9 ảnh còn thiếu · 0 credit");
			assert.equal(calls.length, 0);
			page.on("dialog", (d) => d.accept());
			if (stale) {
				let uploads = 0;
				page.on("request", (r) => {
					if (r.method() === "POST" && r.url() === boardUrl + "/image")
						uploads++;
				});
				await click("Tạo 9 ảnh còn thiếu · 0 credit");
				await page
					.locator("[data-sequence]")
					.getByText(/Phân cảnh đã đổi ở nơi khác/)
					.waitFor();
				assert.equal(calls.length, 1);
				assert.equal(uploads, 0);
				const latest = await (await page.request.get(boardUrl)).json();
				assert.equal(
					latest.board.sequence.shots[0].visual,
					"Updated from another tab",
				);
				assert.equal(latest.board.sequence.shots[0].image, undefined);
				const checked = page.waitForResponse(
					(r) => r.url() === boardUrl && r.request().method() === "GET",
				);
				await click("Tạo 9 ảnh còn thiếu · 0 credit");
				await checked;
				await page.waitForFunction(
					() =>
						document.body.textContent.includes("Phân cảnh đã đổi ở nơi khác") &&
						!document.body.textContent.includes("Dừng sau ảnh này"),
				);
				assert.equal(calls.length, 1);
				await page.reload();
				await click("Ảnh phân cảnh · 0/9");
				calls.length = 0;
				console.log(
					"PASS V03 refuses stale prompt before dispatch and late image before upload",
				);
			}
			await click("Tạo 9 ảnh còn thiếu · 0 credit");
			const panel = page.locator("[data-sequence]");
			await button("Tạo 8 ảnh còn thiếu · 0 credit").waitFor();
			assert.equal(calls.length, 1);
			await click("Tạo 8 ảnh còn thiếu · 0 credit");
			await panel
				.getByText(
					process.argv.includes("--flow-quota")
						? /Flow đã hết hạn mức tạo ảnh.*Dự kiến đặt lại lúc/
						: /Flow chưa xác nhận giá/,
				)
				.waitFor();
			assert.equal(calls.length, 3);
			const url = root + "/board/" + item.id + "/1";
			const read = async () => (await page.request.get(url)).json();
			const first = await read();
			assert.equal(first.board.sequence.shots.filter((s) => s.image).length, 2);
			const bad = structuredClone(first);
			bad.board.sequence.shots[0].image.prior = "0".repeat(64);
			assert.equal((await post(url, bad)).status(), 404);
			if (sync) {
				const tagged = structuredClone(first);
				const id = randomUUID();
				const other = randomUUID();
				tagged.board.sequence.series = {
					name: "Pilot",
					look: "",
					cast: "",
					setting: "",
					characters: [id, other].map((id, i) => ({
						id,
						name: `An${i}`,
						appearance: "short hair",
						wardrobe: "shirt",
					})),
				};
				const cast = [
					[id],
					[id],
					[id],
					[],
					[other],
					[id],
					[id, other],
					[id],
					[other, id],
				];
				tagged.board.sequence.shots.forEach((s, i) => {
					s.characters = cast[i];
					if (i === 7)
						s.visual =
							"High oblique, beige sleeve and left hand lower a receiver onto the desk.";
				});
				assert.equal((await post(url, tagged)).status(), 200);
				first.board.sequence.shots = tagged.board.sequence.shots;
			}
			await page.reload();
			await click("Ảnh phân cảnh · 2/9");
			await click("Tạo 7 ảnh còn thiếu · 0 credit");
			await button("Ảnh phân cảnh · 9/9").waitFor({ timeout: 45000 });
			await page.getByText("9/9 ảnh · 0 đã duyệt", { exact: true }).waitFor();
			assert.deepEqual(
				calls.map((c) => c.slot),
				[0, 1, 2, 2, 3, 4, 5, 0, 1, 2],
			);
			assert.ok(calls.every((c) => c.kind === "image" && c.limit === 0));
			assert.equal(new Set(calls.map((c) => c.id)).size, 10);
			const complete = await read();
			if (sync) {
				const rows = complete.board.sequence.shots;
				const ref = async (i) =>
					(
						await (
							await page.request.get(`${url}/image/${rows[i].image.digest}`)
						).json()
					).data;
				assert.match(calls[3].batch, /^[a-f0-9-]{36}$/);
				assert.notEqual(calls[2].batch, calls[3].batch);
				assert.equal(new Set(calls.slice(3).map((x) => x.batch)).size, 1);
				assert.deepEqual(
					calls.slice(3).map((x) => x.last),
					[false, false, false, false, false, false, true],
				);
				assert.deepEqual(
					calls.slice(3).map((x) => !!x.reference),
					[false, false, false, true, false, false, true],
				);
				assert.equal(calls[6].reference, await ref(2));
				assert.equal(calls[9].reference, await ref(6));
				assert.ok(calls.every((c) => !c.image));
				assert.match(calls[6].prompt, /NEW shot/);
				assert.match(calls[8].prompt, /sleeve and left hand/);
				console.log(
					"PASS V06 references match only the same explicit cast, no old draft or anonymous frame",
				);
			}
			assert.deepEqual(
				complete.board.sequence.shots.slice(0, 2),
				first.board.sequence.shots.slice(0, 2),
			);
			await click("Trang trước");
			await inspectStudio("gallery");
			await button("Xem ảnh shot 1").focus();
			await page.keyboard.press("Enter");
			await page
				.getByRole("textbox", { name: "Chỉ dẫn ảnh", exact: true })
				.fill("Close-up coffee cup");
			await click("Tạo lại ảnh");
			await button("Đổi về ảnh trước").waitFor();
			assert.ok(calls.at(-1).prompt.includes("Close-up coffee cup"));
			const regenerated = await read();
			assert.notEqual(
				regenerated.board.sequence.shots[0].image.digest,
				first.board.sequence.shots[0].image.digest,
			);
			assert.deepEqual(
				regenerated.board.sequence.shots.slice(1),
				complete.board.sequence.shots.slice(1),
			);
			await click("Đổi về ảnh trước");
			await click("Duyệt ảnh");
			await click("Lưu phân cảnh");
			const otherTabRevisions = Number(stale) + Number(sync);
			await panel
				.getByText(`Đã lưu bản ${13 + otherTabRevisions}`, { exact: true })
				.waitFor();
			const saved = await read();
			assert.equal(
				saved.board.sequence.shots[0].image.digest,
				first.board.sequence.shots[0].image.digest,
			);
			assert.equal(saved.board.sequence.shots[0].image.approved, true);
			await click("Duyệt ảnh đã tạo trên trang này");
			await click("Lưu phân cảnh");
			await panel
				.getByText(`Đã lưu bản ${14 + otherTabRevisions}`, { exact: true })
				.waitFor();
			const batch = await read();
			assert.equal(
				batch.board.sequence.shots.filter((x) => x.image.approved).length,
				8,
			);
			assert.equal(batch.board.sequence.shots[8].image.approved, false);
			if (process.argv.includes("--clips")) {
				const before = calls.length;
				page.removeAllListeners("dialog");
				let partial = "";
				page.once("dialog", async (d) => {
					partial = d.message();
					await d.dismiss();
				});
				await click("Tạo 8 clip còn thiếu · 0 credit");
				assert.match(partial, /8 ảnh đã duyệt.*bỏ qua khung chưa duyệt/);
				assert.equal(calls.length, before);
				page.on("dialog", (d) => d.accept());
			}
			const manifestUrl = url + "/manifest/";
			assert.equal(
				(
					await page.request.get(manifestUrl + (14 + otherTabRevisions))
				).status(),
				409,
			);
			await click("Trang sau");
			await click("Duyệt ảnh");
			await click("Lưu phân cảnh");
			await panel
				.getByText(`Đã lưu bản ${15 + otherTabRevisions}`, { exact: true })
				.waitFor();
			const download = page.waitForEvent("download");
			await click("Tải danh sách cảnh đã duyệt");
			const manifest = JSON.parse(
				await readFile(await (await download).path(), "utf8"),
			);
			assert.equal(manifest.revision, 15 + otherTabRevisions);
			assert.equal(manifest.itemId, item.id);
			assert.equal(manifest.workspaceId, ws.id);
			assert.deepEqual(
				manifest.shots.map((s) => s.imageDigest),
				batch.board.sequence.shots.map((s) => s.image.digest),
			);
			assert.equal(
				(
					await page.request.get(manifestUrl + (14 + otherTabRevisions))
				).status(),
				409,
			);
			assert.deepEqual(
				await (
					await page.request.get(manifestUrl + (15 + otherTabRevisions))
				).json(),
				manifest,
			);
			assert.ok(
				[403, 404].includes(
					(
						await page.request.get(
							manifestUrl.replace(ws.id, "otherworkspace") +
								(15 + otherTabRevisions),
						)
					).status(),
				),
			);
			if (sync) {
				const inputs = [];
				const name = (n) => `Tạo giọng và căn ${n} khung`;
				await page.route(`${url}/speech`, async (route) => {
					if (route.request().method() === "GET") return route.fallback();
					const input = route.request().postDataJSON();
					inputs.push(input);
					const headers = {
						"access-control-allow-origin": origin,
						"access-control-allow-credentials": "true",
					};
					if (inputs.length === 3)
						return route.fulfill({ status: 429, headers });
					const r = await post(`${url}/voice`, {
						data: Buffer.alloc(32000 + inputs.length * 320, 1).toString(
							"base64",
						),
					});
					return route.fulfill({
						response: r,
						headers: { ...r.headers(), ...headers },
					});
				});
				page.removeAllListeners("dialog");
				const dismissed = page.waitForEvent("dialog").then(async (d) => {
					assert.match(d.message(), /đến ElevenLabs/);
					await d.dismiss();
				});
				await click(name(9));
				await dismissed;
				assert.equal(inputs.length, 0);
				page.on("dialog", (d) => d.accept());
				await click(name(9));
				await panel.getByText(/Hết hạn mức giọng đọc/).waitFor();
				const partial = await read();
				assert.equal(
					partial.board.sequence.shots.filter((s) => s.voiceDigest).length,
					2,
				);
				await page.reload();
				await click("Ảnh phân cảnh · 9/9");
				await click(name(7));
				await button(name(1)).waitFor({ state: "hidden" });
				await panel.getByText(/Đã căn hình theo giọng đọc/).waitFor();
				const synced = (await read()).board.sequence.shots;
				assert.equal(inputs.length, 10);
				assert.ok(
					inputs.every(
						(x) =>
							x.consent &&
							x.route.provider === "elevenlabs" &&
							x.route.revision === 0,
					),
				);
				assert.deepEqual(
					synced.map((s) => s.durationMs),
					[1010, 1020, 1040, 1050, 1060, 1070, 1080, 1090, 1100],
				);
				assert.deepEqual(
					inputs.filter((_, i) => i !== 2).map((x) => x.text),
					synced.map((s) => s.narration),
				);
				assert.ok(synced.every((s) => s.voiceDigest && s.image.approved));
				console.log(
					"PASS V07 consent, quota stop, resume missing only, 9 audio durations and image approvals",
				);
			}
			if (process.argv.includes("--clips")) {
				const videos = () => calls.filter((c) => c.kind === "video");
				const cap = page.getByLabel("Trần cho clip này");
				assert.equal(await cap.inputValue(), "0");
				page.removeAllListeners("dialog");
				await cap.selectOption("20");
				let question = "";
				page.once("dialog", async (d) => {
					question = d.message();
					await d.dismiss();
				});
				await click("Tạo clip với Flow");
				assert.match(question, /20 credit/);
				assert.equal(videos().length, 0);
				assert.equal(await cap.inputValue(), "0");
				page.on("dialog", (d) => d.accept());
				await click("Tạo clip với Flow");
				await panel.getByText(/Flow chưa xác nhận giá/).waitFor();
				assert.equal((await read()).revision, 15 + otherTabRevisions);
				await click("Tạo clip với Flow");
				await button("Tạo lại clip với Flow").waitFor({ timeout: 60000 });
				const clipState = await read();
				assert.equal(clipState.revision, 16 + otherTabRevisions);
				const ninth = clipState.board.sequence.shots[8].image;
				assert.ok(ninth.clipDigest);
				assert.equal(videos()[1].slot, 2);
				assert.equal(
					videos()[1].image,
					(
						await (
							await page.request.get(url + "/image/" + ninth.digest)
						).json()
					).data,
				);
				assert.equal(
					(
						await (
							await page.request.get(manifestUrl + (16 + otherTabRevisions))
						).json()
					).shots[8].clipDigest,
					ninth.clipDigest,
				);
				await inspectStudio("clips");
				await click("Tạo 8 clip còn thiếu · 0 credit");
				await button("Tạo 7 clip còn thiếu · 0 credit").waitFor({
					timeout: 60000,
				});
				await page.reload();
				await click("Ảnh phân cảnh · 9/9");
				await click("Tạo 7 clip còn thiếu · 0 credit");
				await panel.getByText(/Flow chưa xác nhận giá/).waitFor();
				const after = await read();
				assert.equal(after.revision, 17 + otherTabRevisions);
				assert.ok(after.board.sequence.shots[0].image.clipDigest);
				assert.equal(
					after.board.sequence.shots[8].image.clipDigest,
					ninth.clipDigest,
				);
				assert.deepEqual(
					videos().map((c) => c.slot),
					[2, 2, 0, 1],
				);
				assert.ok(
					videos().every(
						(c) => c.limit === 0 && c.prompt.includes("first frame"),
					),
				);
				assert.equal(new Set(videos().map((c) => c.id)).size, 4);
				if (process.argv.includes("--omni")) {
					page.removeAllListeners("dialog");
					const mode = page.getByRole("combobox", { name: /Clip còn thiếu/ });
					assert.equal(await mode.locator("option").count(), 2);
					assert.equal(await mode.locator('option[value="short"]').count(), 0);
					const secs = after.board.sequence.shots
						.slice(1, 8)
						.map((s) =>
							Math.max(3, Math.min(10, Math.ceil(s.durationMs / 1000))),
						);
					const total = secs.reduce((a, b) => a + b);
					await mode.selectOption("fit");
					page.once("dialog", async (d) => {
						question = d.message();
						await d.dismiss();
					});
					await click("Tạo 7 clip còn thiếu · tối đa " + total + " credit");
					assert.ok(question.includes(total + " credit Flow cho 7 clip"));
					assert.equal(videos().length, 4);
					page.once("dialog", async (d) => {
						question = d.message();
						await d.accept();
					});
					await click("Tạo 7 clip còn thiếu · tối đa " + total + " credit");
					await button("Tạo 6 clip còn thiếu · 0 credit").waitFor({
						timeout: 60000,
					});
					await panel
						.getByText(/Flow yêu cầu xác nhận quyền tải ảnh lên/)
						.waitFor();
					assert.match(question, /Omni Flash 1.2 · 360p/);
					assert.equal(videos().length, 6);
					for (const [index, c] of videos().slice(4).entries()) {
						assert.equal(c.batch, videos()[4].omni.id);
						assert.equal(c.last, false);
						assert.deepEqual(c.omni.seconds, secs);
						assert.equal(c.omni.total, total);
						assert.equal(c.omni.confirmed, true);
						assert.equal(c.omni.index, index);
						assert.equal(c.limit, secs[index]);
						assert.equal(c.omni.id, videos()[4].omni.id);
					}
					assert.equal(await mode.inputValue(), "free");
					console.log(
						"PASS Omni cancel, confirmed budget, per-shot limits, price stop, remaining clips",
					);
				}
				console.log(
					"PASS Flow clips consent, price lock, shot 9, binding, stop, resume and skip existing",
				);
			}
			if (process.argv.includes("--ten")) {
				const v = await read();
				const list = v.board.sequence.shots;
				for (const row of list) row.durationMs = 66666;
				list[0].durationMs += 7;
				assert.equal((await post(url, v)).status(), 200);
				const start = url + "/render/";
				assert.equal(
					(await post(start + (v.revision + 1), { confirm: true })).status(),
					400,
				);
				v.revision++;
				list[0].durationMs--;
				assert.equal((await post(url, v)).status(), 200);
				const target = start + (v.revision + 1);
				assert.equal((await post(target, { confirm: true })).status(), 200);
				const until = Date.now() + 600000;
				let state;
				do {
					await page.waitForTimeout(4000);
					state = await (await page.request.get(target)).json();
					console.log("10min", state.state, state.progress);
				} while (state.state === "pending" && Date.now() < until);
				assert.equal(state.state, "ready");
				const data = await (await page.request.get(target + "/file")).body();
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
							"-show_format",
							"-of",
							"json",
							"pipe:0",
						],
						{ input: data },
					),
				);
				assert.equal(+probe.streams[0].nb_frames, 18000);
				assert.equal(+probe.format.duration, 600);
				assert.deepEqual(
					probe.streams.map((x) => x.codec_name),
					["h264", "aac", "mov_text"],
				);
				console.log("PASS 600s", data.length, "bytes, 600001ms denied");
			}
			if (process.argv.includes("--long")) {
				const docker = (args, input) =>
					execFileSync(
						"docker",
						[
							"run",
							"--rm",
							"-i",
							"--network",
							"none",
							"nextsocial-p1:local",
							...args,
						],
						{ input, maxBuffer: 8000000 },
					);
				const buffer = docker([
					"ffmpeg",
					"-v",
					"error",
					"-f",
					"lavfi",
					"-i",
					"testsrc2=size=270x480:rate=24",
					"-t",
					"4",
					"-c:v",
					"libx264",
					"-movflags",
					"frag_keyframe+empty_moov",
					"-f",
					"mp4",
					"pipe:1",
				]);
				await page
					.getByLabel("Clip MP4 cho shot")
					.setInputFiles({ buffer, name: "motion.mp4", mimeType: "video/mp4" });
				await button("Gỡ clip").waitFor({ timeout: 60000 });
				await page.waitForFunction(
					() =>
						document.querySelector('video[aria-label="Clip của shot"]')
							?.readyState >= 1,
				);
				await click("Lưu phân cảnh");
				await panel
					.getByText(`Đã lưu bản ${16 + otherTabRevisions}`, { exact: true })
					.waitFor();
				const v = await read();
				const list = v.board.sequence.shots;
				assert.ok(list[8].image.clipDigest);
				const voice = Buffer.alloc(32000 * 6 + 544);
				for (let i = 0; i < voice.length / 2; i++)
					voice.writeInt16LE(Math.round(5000 * Math.sin(i * 0.18)), 2 * i);
				const ref = await (
					await post(url + "/voice", { data: voice.toString("base64") })
				).json();
				assert.equal(ref.durationMs, 6017);
				for (const row of list) row.durationMs = 8023;
				list[0].voiceDigest = ref.digest;
				list[0].durationMs = ref.durationMs;
				const fake = structuredClone(v);
				fake.board.sequence.shots[0].image.clipDigest = "9".repeat(64);
				assert.equal((await post(url, fake)).status(), 404);
				assert.equal((await post(url, v)).status(), 200);
				const endpoint = url + "/render/" + (17 + otherTabRevisions);
				assert.equal(
					(
						await post(url + "/render/" + (16 + otherTabRevisions), {
							confirm: true,
						})
					).status(),
					409,
				);
				assert.equal((await post(endpoint, { confirm: false })).status(), 422);
				await page.reload();
				await click("Ảnh phân cảnh · 9/9");
				await click("Xuất MP4");
				await panel.getByText(/Đang dựng ·/).waitFor();
				assert.equal((await post(endpoint, { confirm: true })).status(), 200);
				const file = page.getByRole("link", { name: "Tải MP4 dọc" });
				await file.or(button("Dựng lại MP4")).waitFor({ timeout: 180000 });
				assert.ok(await file.isVisible(), "worker failed");
				await click("Xem trước MP4");
				await page.waitForFunction(
					() => {
						const v = document.querySelector(
							'video[aria-label="Bản MP4 đã ghép"]',
						);
						return (
							v?.videoWidth === 720 &&
							v.videoHeight === 1280 &&
							Math.abs(v.duration - 70.201) < 0.04 &&
							v.textTracks[0]?.cues?.length === 9 &&
							v.textTracks[0].mode === "hidden"
						);
					},
					undefined,
					{ timeout: 15000 },
				);
				await click("Đóng xem trước");
				const download = page.waitForEvent("download");
				await file.click();
				const mp4 = await readFile(await (await download).path());
				const out = JSON.parse(
					docker(
						[
							"ffprobe",
							"-v",
							"error",
							"-count_packets",
							"-show_streams",
							"-show_format",
							"-of",
							"json",
							"pipe:0",
						],
						mp4,
					),
				);
				assert.deepEqual(
					out.streams.map((x) => x.codec_name),
					["h264", "aac", "mov_text"],
				);
				assert.equal(+out.streams[0].nb_frames, Math.round(70.201 * 30));
				if (process.argv.includes("--karaoke")) {
					assert.equal(out.streams[2].disposition.default, 0);
					// A still image with narration must change the position of the yellow words.
					const frames = docker(
						[
							"ffmpeg",
							"-v",
							"error",
							"-i",
							"pipe:0",
							"-an",
							"-t",
							"6",
							"-vf",
							"fps=4,crop=720:240:0:800,scale=360:120,format=rgb24",
							"-f",
							"rawvideo",
							"pipe:1",
						],
						mp4,
					);
					const step = 360 * 120 * 3;
					const lit = new Set();
					const mask = new Map();
					for (let i = 0; i < frames.length; i += 3) {
						if (frames[i] > 190 && frames[i + 1] > 160 && frames[i + 2] < 130) {
							lit.add(Math.floor(i / step));
							mask.set(i % step, (mask.get(i % step) ?? 0) + 1);
						}
					}
					assert.ok(
						lit.size >= 2 &&
							[...mask.values()].filter((n) => n < lit.size).length > 35,
						"No moving word highlights",
					);
				}
				assert.ok(Math.abs(+out.format.duration - 70.201) < 0.04);
				const sub = docker(
					[
						"ffmpeg",
						"-v",
						"error",
						"-i",
						"pipe:0",
						"-map",
						"0:s",
						"-f",
						"srt",
						"pipe:1",
					],
					mp4,
				).toString();
				let at = -1;
				for (const shot of list) {
					const next = sub.indexOf(shot.narration, at + 1);
					assert.ok(next > at);
					at = next;
				}
				const samples = docker(
					[
						"ffmpeg",
						"-v",
						"error",
						"-i",
						"pipe:0",
						"-map",
						"0:a",
						"-ar",
						"16000",
						"-f",
						"s16le",
						"pipe:1",
					],
					mp4,
				);
				const peak = (sec) => {
					let n = 0;
					for (let i = 32000 * sec; i < 32000 * (sec + 1); i += 2)
						n = Math.max(n, Math.abs(samples.readInt16LE(i)));
					return n;
				};
				assert.ok(peak(2) > 3000 && peak(8) < 20 && peak(65) < 20);
				const pixels = docker(
					[
						"ffmpeg",
						"-v",
						"error",
						"-i",
						"pipe:0",
						"-map",
						"0:v",
						"-vf",
						"fps=1,scale=36:64,format=gray",
						"-f",
						"rawvideo",
						"pipe:1",
					],
					mp4,
				);
				const delta = (a, b) => {
					let d = 0;
					for (let i = 0; i < 2304; i++)
						d += Math.abs(pixels[a * 2304 + i] - pixels[b * 2304 + i]);
					return d / 2304;
				};
				assert.ok(delta(63, 64) > 1 && delta(67, 68) < 1 && delta(1, 2) < 1);
				assert.equal(await db.boardExport.count({ where: w }), 1);
				assert.equal(
					(
						await page.request.get(
							endpoint.replace(ws.id, "otherworkspace") + "/file",
						)
					).status(),
					403,
				);
				assert.equal((await post(url, await read())).status(), 200);
				assert.equal(
					(await page.request.get(endpoint + "/file")).status(),
					409,
				);
				console.log("PASS long render", out.format.duration, mp4.length);
			}
			assert.deepEqual(errors, []);
			// Let the gallery finish fetching media before removing its local routes.
			await page.waitForLoadState("networkidle");
			await page.unrouteAll({ behavior: "wait" });
			console.log(
				"PASS 9 shots, cancel, 0 credit, price stop, reload, resume, asset scope, regenerate, restore, approve",
			);
		} else {
			await button("Ảnh và Flow").waitFor();
			const idea = page.getByRole("textbox", {
				name: "Ý tưởng video",
				exact: true,
			});
			await page.getByText("Chỉnh chi tiết", { exact: true }).waitFor();
			await inspectStudio("script");
			await idea.fill("Một ngày ở xưởng rang");
			await page
				.getByText(/Không gửi bài gốc/)
				.first()
				.waitFor();
			await click("Chỉnh chi tiết");
			assert.equal(
				await page.getByLabel("Chủ đề phân cảnh", { exact: true }).inputValue(),
				"Một ngày ở xưởng rang",
			);
			await click("Về trợ lý AI");
			assert.equal(await idea.inputValue(), "Một ngày ở xưởng rang");
			await click("Ảnh và Flow");
			await page
				.getByText("Google Flow · gflow-cli", { exact: true })
				.waitFor();
			await inspectStudio("empty");
			const motionToggle = page.getByText("Chuyển động cảnh 1", {
				exact: true,
			});
			await motionToggle.press("Enter");
			await page.getByLabel("Chỉ dẫn chuyển động cảnh 1").waitFor();
			await motionToggle.press("Enter");
			for (let i = 1; i <= 6; i++) {
				await click("Cảnh " + i);
				await page
					.getByLabel("Chi tiết ảnh Flow cảnh " + i)
					.fill("Local sample " + i);
			}
			await page.getByText("Chuyển động cảnh 6", { exact: true }).click();
			await page.getByLabel("Chỉ dẫn chuyển động cảnh 6").fill("Slow pan");
			await page.getByText("Chuyển động cảnh 6", { exact: true }).click();
			await click("Gửi 6 mô tả và tự tạo ảnh 0 credit với Flow");
			await page.getByText(/Đã xử lý các cảnh/).waitFor();
			assert.deepEqual(
				calls.map((job) => job.slot),
				[0, 1, 2, 3, 4, 5],
			);
			for (const job of calls) {
				assert.equal(job.limit, 0);
				assert.equal(
					job.plan,
					"workspaces/" + ws.id + "/studio-ai/plan/" + item.id + "/1",
				);
				assert.ok(job.prompt.includes("Local sample " + (job.slot + 1)));
				await page
					.getByAltText("Ảnh cảnh " + (job.slot + 1), { exact: true })
					.waitFor();
			}
			await inspectStudio("review");
			await click("Dùng bộ ảnh này → Tạo video");
			await click("Cảnh 6");
			await inspectStudio("video");
			assert.equal(
				await page.getByLabel("Chỉ dẫn chuyển động cảnh 6").inputValue(),
				"Slow pan",
			);
			page.once("dialog", (d) => d.dismiss());
			await click("Tạo video cảnh 6 với Flow");
			assert.equal(calls.length, 6);
			page.once("dialog", (d) => d.accept());
			await click("Tạo video cảnh 6 với Flow");
			await page.getByText(/Flow chưa xác nhận giá/).waitFor();
			assert.equal(calls.length, 7);
			assert.equal(calls[6].limit, 0);
			assert.ok(calls[6].image.startsWith("/9j/"));
			for (const job of calls) {
				assert.match(
					job.plan,
					/^workspaces\/[a-zA-Z0-9_-]{1,80}\/studio-ai\/plan\/[0-9a-f-]{36}\/[0-9]{1,9}$/,
				);
			}
			if (files) {
				page.once("dialog", (d) => d.accept());
				await click("Tạo video cảnh 6 với Flow");
				await page.waitForFunction(() =>
					Array.from(document.querySelectorAll("video[controls]")).some(
						(v) => v.videoWidth === 720 && v.videoHeight === 1280,
					),
				);
				assert.equal(calls.length, 8);
				console.log("PASS local PNG and MP4 playback");
			}
			assert.deepEqual(errors, []);
			console.log(
				"PASS gflow-cli routing, 6 ordered scenes, video cancel and price lock",
			);
		}
	} else if (process.argv.includes("--flow-image")) {
		await click("Ảnh và Flow");
		await page.evaluate(() => {
			window.addEventListener("message", (e) => {
				if (e.data?.source === "ns-flow-studio" && e.data.type === "start")
					window.testFlow = e.data;
			});
			window.postMessage(
				{ source: "ns-flow-extension", type: "ready", images: true },
				location.origin,
			);
		});
		const start = button("Tạo ảnh cảnh 1 với Flow");
		assert.ok(await start.isDisabled());
		await page.getByText("Phong cách và góc máy", { exact: true }).click();
		await page.getByText("Chuyển động cảnh 1", { exact: true }).click();
		await page
			.getByLabel("Phong cách chung cho 6 cảnh")
			.selectOption("mystery");
		await page
			.getByLabel("Giữ nhất quán giữa các cảnh")
			.fill("Blue coat, amber light");
		await page
			.getByLabel("Chi tiết ảnh Flow cảnh 1")
			.fill("A child at the window of an old train");
		await page.getByLabel("Chỉ dẫn chuyển động cảnh 1").fill("My own motion");
		await click("Gợi ý chuyển động cho cảnh còn trống");
		assert.equal(
			await page.getByLabel("Chỉ dẫn chuyển động cảnh 1").inputValue(),
			"My own motion",
		);
		assert.equal(
			await page.getByText(/Cài đặt model|Chọn riêng model/).count(),
			0,
		);
		await click("Lưu chỉ dẫn của bài");
		await page.getByText(/Đã lưu chỉ dẫn/).waitFor();
		const { plan } = await (
			await page.request.get(`${root}/plan/${item.id}/1`)
		).json();
		assert.equal(new Set(plan.motions).size, 6);
		assert.equal(new Set(plan.flow.shots).size, 6);
		assert.equal(plan.flow.style, "mystery");
		page.once("dialog", (d) => d.accept());
		await start.click();
		await page.waitForFunction(() => window.testFlow?.kind === "image");
		const req = await page.evaluate(() => window.testFlow);
		assert.equal(req.image, undefined);
		assert.match(req.prompt, /old train.*mystery.*amber light.*9:16/s);
		await page.evaluate(() => {
			const c = document.createElement("canvas");
			c.width = 360;
			c.height = 640;
			c.getContext("2d").fillRect(0, 0, 360, 640);
			window.postMessage(
				{
					source: "ns-flow-extension",
					type: "picture",
					data: c.toDataURL().split(",")[1],
					id: window.testFlow.id,
				},
				location.origin,
			);
		});
		await page.getByAltText("Ảnh trả về từ Google Flow").waitFor();
		await click("Áp dụng ảnh vào cảnh 1");
		await page.getByText(/Ảnh đã chọn · flow-canh-1.png/).waitFor();
		await page.evaluate(() => {
			window.postMessage(
				{
					source: "ns-flow-extension",
					type: "ready",
					images: true,
					autoImages: true,
					creditImages: true,
				},
				location.origin,
			);
		});
		for (let i = 2; i <= 6; i++) {
			await click("Cảnh " + i);
			await page
				.getByLabel("Chi tiết ảnh Flow cảnh " + i)
				.fill("Test scene " + i);
		}
		await click("Cảnh 1");
		await click("Tạo 5 ảnh bằng credit Flow");
		await page.waitForFunction(
			() => window.testFlow?.slot === 1 && window.testFlow.credits === true,
		);
		await click("Dừng tạo ảnh");
		await page.getByText(/Đã dừng nhận ảnh/).waitFor();
		await page.evaluate(() => {
			window.testFlow = null;
		});
		await click("Gửi 5 mô tả và tự tạo ảnh 0 credit với Flow");
		await page.waitForFunction(
			() =>
				window.testFlow?.slot === 1 &&
				!!window.testFlow.batch &&
				!window.testFlow.credits,
		);
		await page.evaluate(() =>
			window.postMessage(
				{
					source: "ns-flow-extension",
					type: "picture",
					id: crypto.randomUUID(),
					data: "broken",
				},
				location.origin,
			),
		);
		await click("Dừng tạo ảnh");
		await page.evaluate(() =>
			window.postMessage(
				{
					source: "ns-flow-extension",
					type: "picture",
					id: window.testFlow.id,
					data: "broken",
				},
				location.origin,
			),
		);
		await page.getByText(/Đã dừng nhận ảnh/).waitFor();
		await click("Cảnh 1");
		await page
			.getByText("Ảnh đã chọn · flow-canh-1.png", { exact: true })
			.waitFor();
		console.log("PASS existing image skipped, cancellation preserves scene");
		await click("Dựng video");
		await page.getByText("flow-canh-1.png", { exact: true }).waitFor();
		await click("Ảnh và Flow");
		page.once("dialog", (d) => d.accept());
		await click("Tạo video cảnh 1 với Flow");
		await page.waitForFunction(() => window.testFlow?.kind === "video");
		const clip = await page.evaluate(() => window.testFlow);
		assert.equal(clip.prompt, "My own motion");
		assert.ok(clip.image.startsWith("/9j/"));
		assert.deepEqual(errors, []);
		console.log(
			"PASS Flow image, saved scene direction, preserve motion, reuse JPEG as first frame",
		);
	} else if (process.argv.includes("--gemini")) {
		const cloud = [
			"gemini:gemini-3.5-flash-lite",
			"gemini:gemini-3.1-flash-lite",
		];
		const info = await (await page.request.get(models)).json();
		const quotas = cloud.map((model) => ({
			model,
			rpm: 15,
			rpd: 500,
			tpm: 250000,
			reserved: 0,
			used: 0,
			recent: 0,
			paused: false,
		}));
		const calls = [];
		await page.route("**/studio-ai/models", (route) =>
			route.fulfill({ json: { ...info, cloud, quotas } }),
		);
		await page.route("**/studio-ai/playground", (route) => {
			const { model, consent } = route.request().postDataJSON();
			calls.push([model, consent]);
			return route.fulfill({
				json: {
					output:
						model === cloud[0]
							? { task: "error", reason: "WAITING_QUOTA" }
							: { task: "visual", text: "Blue woven basket boat", model },
					cost: 0,
					ms: 8,
				},
			});
		});
		await page.goto(`${APP_BASE_URL}/workspaces/${ws.id}/playground`);
		await page
			.getByText(/còn tối đa 500/)
			.first()
			.waitFor();
		for (const box of await page.getByRole("checkbox").all())
			await box.uncheck();
		await page.getByLabel("Nội dung thử").fill("Thuyền thúng");
		await page.getByRole("checkbox", { name: cloud[0] }).check();
		await page.getByLabel(/Model dự phòng/).selectOption(cloud[1]);
		for (const width of [390, 768, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			assert.ok(
				await page
					.locator(".playground")
					.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
			);
		}
		let confirms = 0;
		page.on("dialog", async (dialog) => {
			confirms++;
			await dialog.accept();
		});
		await click("Chạy thử (1)");
		await page.getByText("Blue woven basket boat", { exact: true }).waitFor();
		assert.equal(confirms, 2);
		assert.deepEqual(
			calls,
			cloud.map((id) => [id, true]),
		);
		assert.deepEqual(errors, []);
		console.log(
			"PASS mocked Gemini quotas, two confirmations, single fallback, mobile and desktop",
		);
	} else if (process.argv.includes("--playground")) {
		const url = `${root}/playground`;
		const { version, defaults } = await (await page.request.get(models)).json();
		assert.equal(
			(
				await post(models, { version, defaults, disabled: [defaults.visual] })
			).status(),
			409,
		);
		await page.goto(`${APP_BASE_URL}/workspaces/${ws.id}/playground`);
		const field = page.getByLabel("Nội dung thử");
		await field.fill(
			"Một chiếc thuyền thúng màu xanh trên bãi cát Mỹ Khê lúc bình minh, xa xa là núi Sơn Trà.",
		);
		const small = page
			.locator(".model-choice")
			.filter({ hasText: "qwen3-0.6b" });
		await small.getByRole("button", { name: "Tắt" }).click();
		await small.getByRole("button", { name: "Bật" }).waitFor();
		const test = {
			task: "visual",
			text: "Coffee",
			model: "qwen3-0.6b",
			runId: randomUUID(),
		};
		assert.equal(
			(await (await post(url, test)).json()).output.reason,
			"NEEDS_CONFIGURATION",
		);
		assert.equal(
			(
				await post(url, { ...test, model: "gemini:gemini-nano-banana-3" })
			).status(),
			422,
		);
		assert.equal(
			(
				await post(url, {
					...test,
					task: "image",
					model: "gemini:gemini-nano-banana-3",
					consent: true,
				})
			).status(),
			403,
		);
		await small.getByRole("button", { name: "Bật" }).click();
		await small.getByRole("button", { name: "Tắt" }).waitFor();
		await small.getByRole("checkbox").check();
		for (const width of [390, 768, 1440]) {
			await page.setViewportSize({ width, height: 960 });
			assert.ok(
				await page
					.locator(".playground")
					.evaluate((el) => el.scrollWidth <= el.clientWidth),
			);
		}
		await click("Chạy thử (2)");
		await page
			.getByRole("button", { name: "Dùng prompt tạo ảnh" })
			.nth(1)
			.waitFor({ timeout: 330000 });
		for (const article of await page.locator(".samples article").all()) {
			console.log(
				await article.locator("h3").innerText(),
				await article.locator("p").last().innerText(),
			);
		}
		await page
			.locator(".samples article")
			.filter({ hasText: "qwen3-1.7b" })
			.getByText("Dùng prompt tạo ảnh")
			.click();
		const response = page.waitForResponse(
			(r) => r.url() === url && r.request().method() === "POST",
			{ timeout: 180000 },
		);
		await click("Chạy thử (1)");
		const image = await response;
		const result = await image.json();
		assert.equal(result.output.task, "image");
		assert.ok(result.ms > 0);
		assert.deepEqual(
			await (await post(url, image.request().postDataJSON())).json(),
			result,
		);
		await page.locator(".preview-art").waitFor();
		await writeFile(
			`.local/ai/playground-${suffix}.jpg`,
			Buffer.from(result.output.data, "base64"),
		);
		console.log("PASS playground", suffix, result.ms);
		assert.deepEqual(errors, []);
	} else if (process.argv.includes("--probe")) {
		const url = root + "/providers/probe";
		const model = "openai:gpt-5.4-mini";
		const cmd = {
			runId: randomUUID(),
			model,
			consent: true,
			revision: 1,
			billing: "OPENAI_PAID_ONCE",
		};
		assert.equal((await post(url, { ...cmd, consent: false })).status(), 422);
		assert.equal(
			(await post(url.replace(ws.id, randomUUID()), cmd)).status(),
			403,
		);
		assert.equal((await post(url, cmd)).status(), 409);
		const available = await (
			await page.request.get(root + "/providers")
		).json();
		const gem = "gemini:gemini-3.8-flash";
		await page.route("**/studio-ai/providers", (r) =>
			r.fulfill({
				json: {
					...available,
					vault: true,
					paidProbeRevision: 1,
					providers: ["openai", "gemini"].map((provider, i) => ({
						provider,
						saved: true,
						revision: 1,
						checkedAt: new Date().toISOString(),
						models: i
							? [gem, "gemini:gemini-pro"]
							: [model, "openai:gpt-image-2"],
						available: i ? [gem] : [],
					})),
				},
			}),
		);
		let sends = 0;
		await page.route("**/providers/probe", (r) => {
			const body = r.request().postDataJSON();
			assert.equal(
				body.billing,
				body.model === model ? "OPENAI_PAID_ONCE" : "FREE_ONLY",
			);
			assert.equal(body.consent, true);
			sends++;
			return r.fulfill({
				json:
					sends === 1
						? { status: "OK", http: 200, ms: 334, tokens: 20 }
						: { status: "UNAVAILABLE", http: 503, ms: 310 },
			});
		});
		await page.goto(APP_BASE_URL + "/workspaces/" + ws.id + "/ai?tab=probe");
		const sendTo = (name) => "Gửi thử " + name;
		await button(sendTo(model)).waitFor();
		assert.equal(await button(sendTo("openai:gpt-image-2")).count(), 0);
		assert.ok(await button(sendTo("gemini:gemini-pro")).isDisabled());
		page.once("dialog", (d) => {
			assert.match(d.message(), /tính phí/);
			return d.dismiss();
		});
		await click(sendTo(model));
		assert.equal(sends, 0);
		page.once("dialog", (d) => d.accept());
		await click(sendTo(model));
		await page.getByText(/Thành công · Đã nhận văn bản/).waitFor();
		page.once("dialog", (d) => d.accept());
		await click(sendTo(gem));
		await page.getByText(/HTTP 503/).waitFor();
		assert.equal(sends, 2);
		await page.getByLabel("Tìm model").fill("5.4");
		assert.equal(await button(sendTo(gem)).count(), 0);
		await page.getByLabel("Tìm model").fill("");
		for (const width of [390, 768, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			assert.ok(
				await page
					.locator(".model-probes")
					.evaluate((el) => el.scrollWidth <= el.clientWidth),
			);
		}
		console.log(
			"PASS probe, roles, consent, cancel, GPT, Gemini, 503, search, responsive",
		);
	} else if (process.argv.includes("--providers")) {
		const url = `${root}/providers`;
		const key = randomUUID();
		const cloud = { ...send, model: "openai:gpt-test" };
		assert.equal((await post(root, cloud)).status(), 403);
		assert.equal((await post(root, { ...cloud, consent: true })).status(), 403);
		assert.equal(
			(await page.request.get(url.replace(ws.id, randomUUID()))).status(),
			403,
		);
		await page
			.getByRole("combobox", { name: "Caption", exact: true })
			.selectOption("qwen3-0.6b");
		await page
			.getByText("Chọn riêng model cho cảnh 1", { exact: true })
			.click();
		await page
			.getByRole("combobox", { name: "Tạo ảnh · cảnh 1", exact: true })
			.selectOption("manual");
		await page.getByLabel("Chỉ dẫn chuyển động cảnh 1").fill("Slow zoom");
		await click("Lưu chỉ dẫn của bài");
		await page.getByText(/Đã lưu chỉ dẫn/).waitFor();
		const planUrl = `${root}/plan/${item.id}/1`;
		assert.equal(
			(await post(planUrl, { revision: 0, plan: null })).status(),
			409,
		);
		await page.reload();
		await click("Ảnh và Flow");
		await page.getByText("Đang dùng cấu hình đã lưu theo bài.").waitFor();
		assert.equal(
			await page.getByLabel("Chỉ dẫn chuyển động cảnh 1").inputValue(),
			"Slow zoom",
		);
		assert.equal(
			await page
				.getByRole("combobox", { name: "Caption", exact: true })
				.inputValue(),
			"qwen3-0.6b",
		);
		assert.ok(await button("Tạo ảnh cảnh 1").isDisabled());
		await page.goto(`${APP_BASE_URL}/workspaces/${ws.id}/ai`);
		const card = page.locator("section").filter({ hasText: "OpenAI" });
		await card.locator("input").fill(key);
		await card.getByRole("button", { name: "Lưu khóa" }).click();
		await page.getByText(/Đã mã hóa/).waitFor();
		assert.equal(await card.locator("input").inputValue(), "");
		const raw = await (await page.request.get(url)).text();
		assert.ok(!raw.includes(key));
		const stored = await db.studioProvider.findFirstOrThrow({ where: w });
		assert.ok(
			stored.credential &&
				!stored.credential.includes(key) &&
				!raw.includes(stored.credential),
		);
		assert.equal(stored.checkedAt, null);
		assert.equal(
			(
				await post(url, { provider: "openai", action: "remove", revision: 0 })
			).status(),
			409,
		);
		await db.membership.updateMany({ where: w, data: { role: "CREATOR" } });
		assert.equal((await page.request.get(url)).status(), 403);
		assert.equal(
			(
				await post(url, { provider: "openai", action: "remove", revision: 1 })
			).status(),
			403,
		);
		await db.membership.updateMany({ where: w, data: { role: "OWNER" } });
		for (const width of [390, 768, 1440]) {
			await page.setViewportSize({ width, height: 940 });
			assert.ok(
				await page
					.locator(".provider-grid")
					.last()
					.evaluate((el) => el.scrollWidth <= el.clientWidth),
			);
		}
		page.once("dialog", (d) => d.accept());
		await card.getByRole("button", { name: "Gỡ khóa" }).click();
		await page.getByText(/Đã gỡ khóa/).waitFor();
		assert.equal(
			(await db.studioProvider.findFirstOrThrow({ where: w })).credential,
			null,
		);
		assert.deepEqual(errors, []);
		console.log(
			"PASS encrypted credentials, RBAC, plan replay, cloud denial and provider center",
		);
	} else {
		if (routing) {
			const info = await (await page.request.get(models)).json();
			assert.ok(info.enabled && info.small && info.canEdit);
			assert.equal(
				(await page.request.get(models.replace(ws.id, randomUUID()))).status(),
				403,
			);
			assert.equal(
				(await post(root, { ...send, model: "Piper vais1000" })).status(),
				422,
			);
			const caption = page.getByRole("combobox", {
				name: "Caption",
				exact: true,
			});
			await caption.selectOption("qwen3-0.6b");
			page.once("dialog", (d) => d.accept());
			await click("Lưu mặc định workspace");
			await page.getByText("Đã cập nhật mặc định workspace.").waitFor();
			assert.equal(
				(await post(models, { version: 0, defaults: info.defaults })).status(),
				409,
			);
			assert.equal(
				(await (await page.request.get(models)).json()).defaults.caption,
				"qwen3-0.6b",
			);
			await caption.selectOption("qwen3-1.7b");
			await click("Dùng mặc định workspace");
			assert.equal(await caption.inputValue(), "qwen3-0.6b");
		}
		await page.getByRole("textbox", { name: "Chủ đề video" }).fill(topic);
		const response = page.waitForResponse(
			(r) => r.url() === root && r.request().method() === "POST",
			{ timeout: 180000 },
		);
		await click("Viết kịch bản 6 cảnh");
		const http = await response;
		const draft = await http.json();
		assert.equal(
			draft.task,
			"script",
			draft.reason || JSON.stringify(draft).slice(0, 120),
		);
		const cmd = http.request().postDataJSON();
		assert.deepEqual(await (await post(root, cmd)).json(), draft);
		assert.equal(
			(await post(root, { ...cmd, text: "another topic" })).status(),
			409,
		);
		assert.match(draft.script.caption, /#\S+ #\S+/u);
		console.log("PASS script, scope, replay");
		if (routing) {
			assert.equal(cmd.model, "qwen3-1.7b");
			assert.equal(
				(await post(root, { ...cmd, model: "qwen3-0.6b" })).status(),
				409,
			);
			const run = async (name, model, task, confirm = false) => {
				const response = page.waitForResponse(
					(r) => r.url() === root && r.request().method() === "POST",
					{ timeout: 180000 },
				);
				if (confirm) page.once("dialog", (d) => d.accept());
				await click(name);
				const res = await response;
				const result = await res.json();
				assert.equal(result.task, task, result.reason);
				assert.equal(result.model, model);
				await button("Dừng tạo").waitFor({ state: "hidden", timeout: 12000 });
				console.log("PASS", name, result.model);
				return result;
			};
			const caption = await run(
				"Viết lại caption",
				"qwen3-0.6b",
				"caption",
				true,
			);
			assert.equal(
				await page.getByLabel("Caption đăng kèm").inputValue(),
				caption.text,
			);
			await page
				.getByText("Chọn riêng model cho cảnh 1", { exact: true })
				.click();
			await page
				.getByRole("combobox", { name: "Chuyển động · cảnh 1", exact: true })
				.selectOption("qwen3-0.6b");
			await page
				.getByRole("combobox", { name: "Tạo ảnh · cảnh 1", exact: true })
				.selectOption("manual");
			assert.ok(await button("Tạo ảnh cảnh 1").isDisabled());
			const motion = await run("Viết chuyển động", "qwen3-0.6b", "motion");
			assert.equal(
				await page.getByLabel("Chỉ dẫn chuyển động cảnh 1").inputValue(),
				motion.text,
			);
			await click("Chọn cảnh 2");
			assert.ok(await button("Tạo ảnh cảnh 2").isEnabled());
			const visual = await run(
				"Viết lại mô tả ảnh",
				"qwen3-1.7b",
				"visual",
				true,
			);
			assert.equal(
				await page.getByLabel("Mô tả ảnh cảnh 2").inputValue(),
				visual.text,
			);
			await click("Chọn cảnh 1");
			assert.equal(
				await page.getByLabel("Chỉ dẫn chuyển động cảnh 1").inputValue(),
				motion.text,
			);
			assert.equal(
				await page
					.getByRole("textbox", { name: "Lời cảnh 1", exact: true })
					.inputValue(),
				draft.script.scenes[0].subtitle,
			);
			await run("Đọc phụ đề cảnh 1", "Piper vais1000", "voice");
			await click("Chọn cảnh 2");
			await run("Tạo ảnh cảnh 2", "LCM DreamShaper v7", "image");
			assert.deepEqual(errors, []);
			console.log("PASS model routing and isolated overrides");
		} else {
			const review = [
				"Một ly cà phê sữa đá bắt đầu từ chiếc phin nhỏ và vài nguyên liệu quen thuộc.",
				"Tráng phin bằng nước nóng rồi cho sữa đặc vào đáy ly.",
				"Cho cà phê xay vào phin, lắc nhẹ cho đều và đặt nắp gài.",
				"Rót ít nước nóng cho cà phê nở, sau đó châm thêm nước.",
				"Đợi cà phê nhỏ giọt xuống ly rồi khuấy đều với sữa đặc.",
				"Thêm vài viên đá và thưởng thức ly cà phê sữa đá tự pha.",
			];
			await page.locator(".studio-lines[open]").waitFor();
			const visuals = [
				"Vietnamese iced coffee, roasted coffee beans and small silver steel coffee filter on rustic wood tabletop, still life",
				"Closeup condensed milk pouring into a clear glass, white milk and steel Vietnamese drip coffee filter, morning sunlight",
				"Top view of a metal coffee filter filled with dark ground coffee, coffee beans on a bamboo table, macro photography",
				"Gooseneck kettle pouring steaming water into steel coffee dripper, warm sunlight on dark wooden counter, macro",
				"Close up spoon swirling dark coffee and creamy condensed milk inside clear glass, caramel marbling, cafe",
				"Tall glass of Vietnamese iced milk coffee, glistening ice cubes and straw, tropical greenery in background, sunny day",
			];
			for (const [i, line] of review.entries()) {
				const field = page.getByRole("textbox", {
					name: `Lời cảnh ${i + 1}`,
					exact: true,
				});
				assert.equal(await field.inputValue(), draft.script.scenes[i].subtitle);
				await field.fill(line);
				const visual = page.getByRole("textbox", {
					name: `Mô tả ảnh cảnh ${i + 1}`,
					exact: true,
				});
				const generated = await visual.inputValue();
				assert.equal(generated, draft.script.scenes[i].prompt);
				assert.match(generated, /^[a-z0-9 ,.'-]+$/i);
				await visual.fill(visuals[i]);
			}
			await page
				.getByText("Kiểm tra lời 6 cảnh trước khi tạo giọng", { exact: true })
				.click();
			await page
				.getByLabel("Caption đăng kèm")
				.fill("Cà phê sữa đá tại nhà #caphe #phin");
			for (const width of [390, 768, 1440]) {
				await page.setViewportSize({ width, height: 1080 });
				assert.ok(
					await page
						.locator(".film")
						.evaluate((e) => e.scrollWidth <= e.clientWidth),
				);
			}
			page.on("response", (r) => {
				if (r.url() === root && r.request().method() === "POST")
					console.log(r.request().postDataJSON().task, r.status());
			});
			await click("Tạo ảnh và giọng còn thiếu");
			await page
				.getByRole("button", { name: "Dừng tạo", exact: true })
				.waitFor({ state: "hidden", timeout: 1100000 });
			assert.equal(
				await page
					.locator(".studio-ai [role=alert]")
					.textContent({ timeout: 500 })
					.catch(() => null),
				null,
			);
			await page.getByText("6/6 cảnh đủ dữ liệu").waitFor();
			await click("Chọn cảnh 1");
			await page.setViewportSize({ width: 1440, height: 2400 });
			await page.evaluate(() => window.scrollTo(0, 0));
			await page
				.locator(".film")
				.screenshot({ path: `.local/ai/studio-${suffix}.png` });
			await page.locator(".film-rights input").check();
			await click("Lưu 6 cảnh");
			await page
				.getByText("v2 · Chờ duyệt", { exact: false })
				.first()
				.waitFor();
			await page.getByText("6/6 cảnh đủ dữ liệu").waitFor();
			const rev = await db.plannedRevision.findFirstOrThrow({
				where: { ...w, version: 2 },
			});
			assert.equal(rev.approvedBy, null);
			assert.equal(rev.text, "Cà phê sữa đá tại nhà #caphe #phin");
			const rows = await db.storyScene.findMany({ where: w });
			assert.equal(rows.length, 6);
			assert.deepEqual(
				rev.sceneKeys.map(
					(key) => rows.find((row) => row.digest === key).subtitle,
				),
				review,
			);
			assert.ok(
				rows.every(
					(s) =>
						s.imageSource.startsWith("LCM") &&
						s.voiceSource.startsWith("Piper"),
				),
			);
			assert.equal((await post(root, cmd)).status(), 409);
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
				const summary = page.getByText("Xuất video và caption", {
					exact: true,
				});
				if (!(await button("Dựng video").isVisible())) await summary.click();
			};

			await schedule();
			await click("Dựng video");
			const link = page.getByRole("link", { name: "Tải MP4", exact: true });
			await link.waitFor({ timeout: 180000 });
			const data = await (
				await page.request.get(await link.getAttribute("href"))
			).body();
			assert.equal(data.subarray(4, 8).toString(), "ftyp");
			await writeFile(`.local/ai/coffee-${suffix}.mp4`, data);
			assert.deepEqual(errors, []);
			console.log("PASS local AI to approved MP4", data.length);
		}
	}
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
