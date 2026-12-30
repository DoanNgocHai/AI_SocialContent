import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { BoardView } from "@ns/contracts";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const bundle = await build({
	entryPoints: ["tests/integration/tep-gallery.jsx"],
	external: ["/campaign-cover.svg"],
	nodePaths: [resolve("apps/web/node_modules")],
	bundle: true,
	write: false,
	outdir: "out",
	jsx: "automatic",
	define: { "process.env.NODE_ENV": '"production"' },
});
const file = (ext) => bundle.outputFiles.find((f) => f.path.endsWith(ext)).text;
// Run only the pure catalog and selection modules in Node.
const pure = await build({
	stdin: {
		contents: 'export * from "./tep-catalog"; export * from "./tep-selection";',
		resolveDir: resolve("apps/web/features/studio/sequence"),
	},
	bundle: true,
	format: "esm",
	write: false,
});
const { catalog, tepDigest, dewExample, dewMovement, suggest } = await import(
	"data:text/javascript;base64," +
		Buffer.from(pure.outputFiles[0].contents).toString("base64")
);
assert.deepEqual(
	catalog.map((c) => c.id),
	Array.from({ length: 18 }, (_, i) => i),
);
const hero = {
	id: crypto.randomUUID(),
	name: "Tép",
	portrait: tepDigest,
	appearance: "Xanh",
	wardrobe: "Kính",
};
const plan = dewExample({
	pace: 4,
	shots: [],
	series: {
		name: "Tép",
		curious: true,
		cast: "Tép",
		setting: "Sân thượng",
		look: "2D",
		characters: [hero],
	},
});
assert.deepEqual(
	plan.shots.map((s) => suggest(plan, s)),
	Array.from({ length: 10 }, (_, i) => i),
);
const actions = plan.shots.map(dewMovement);
assert.ok(actions.every((action) => action && action.length <= 380));
assert.equal(new Set(actions).size, 10);
assert.equal(dewMovement({ ...plan.shots[0], visual: "Mưa rơi" }), undefined);
for (const [visual, id] of [
	["Tép suy nghĩ về quỹ đạo", 14],
	["Tép bất ngờ khi hạt nảy mầm", 15],
	["Tép so sánh hai nam châm", 16],
	["Tép chỉ tay lên mây", 17],
	["Mưa rơi", undefined],
	["Tép cầm kính lúp", 11],
	["Tép thắc mắc vì sao mây bay?", 10],
]) {
	const shot = { ...plan.shots[0], visual };
	assert.equal(
		suggest(
			{
				...plan,
				series: {
					...plan.series,
					characters: [{ ...hero, portrait: "a".repeat(64) }],
				},
			},
			shot,
		),
		undefined,
	);
	assert.equal(suggest(plan, shot), id);
	for (const patch of [
		{ characters: [] },
		{ characters: [hero.id, "guest"] },
		{ location: "Từ sân thượng ra phố" },
		{ image: {} },
	])
		assert.equal(suggest(plan, { ...shot, ...patch }), undefined);
}
let view = JSON.parse(readFileSync("specs/fixtures/storyboard.json", "utf8"));
view.board.sequence = plan;
BoardView.parse(view);
const browser = await chromium.launch({ channel: "chrome" });
try {
	const context = await browser.newContext();
	const errors = [],
		voices = new Map(),
		movies = new Map(),
		images = new Map(),
		uploads = [];
	let release;
	const gate = new Promise((r) => {
		release = r;
	});
	const digest = (b) => createHash("sha256").update(b).digest("hex");
	await context.route("**/*", async (route) => {
		const req = route.request(),
			url = new URL(req.url()),
			path = url.pathname;
		if (url.origin !== "http://127.0.0.1:33006") {
			errors.push(req.url());
			return route.abort();
		}
		if (path === "/")
			return route.fulfill({
				contentType: "text/html",
				body: '<!doctype html><meta charset="utf-8"><main></main>',
			});
		if (/^\/studio\/tep\/\d+\.(jpg|mp4)$/.test(path))
			return route.fulfill({ path: "apps/web/public" + path });
		if (path.startsWith("/api/v1/board/voice/"))
			return route.fulfill({
				json: { data: voices.get(path.split("/").pop()).toString("base64") },
			});
		if (path === "/api/v1/board") return route.fulfill({ json: view });
		if (path === "/api/v1/board/image") {
			const image = req.postDataJSON(),
				key = digest(Buffer.from(image.data, "base64"));
			images.set(key, image);
			return route.fulfill({ json: { digest: key } });
		}
		if (path.startsWith("/api/v1/board/image/"))
			return route.fulfill({ json: images.get(path.split("/").pop()) });
		if (path === "/api/v1/board/clip") {
			const key = digest(req.postDataBuffer());
			movies.set(key, req.postDataBuffer());
			uploads.push(key);
			if (uploads.length === 1) await gate;
			return route.fulfill({ json: { digest: key } });
		}
		if (path.startsWith("/api/v1/board/clip/"))
			return route.fulfill({
				contentType: "video/mp4",
				body: movies.get(path.split("/").pop()),
			});
		if (path === "/save") {
			const { revision, sequence } = req.postDataJSON();
			if (revision !== view.revision) return route.fulfill({ status: 409 });
			view = BoardView.parse({
				revision: revision + 1,
				board: { ...view.board, sequence },
			});
			return route.fulfill({ json: view });
		}
		errors.push(path);
		return route.abort();
	});
	async function open() {
		const page = await context.newPage();
		page.setDefaultTimeout(6000);
		page.on("dialog", (d) => d.accept());
		page.on("pageerror", (e) => {
			console.error(e.stack);
			errors.push(e.message);
		});
		await page.goto("http://127.0.0.1:33006/");
		await page.evaluate((v) => {
			window.process = { env: {} };
			window.initial = v;
		}, view);
		await page.addStyleTag({ content: file(".css") });
		await page.addScriptTag({ content: file(".js") });
		return page;
	}
	const a = await open(),
		b = await open();
	const button = (page, name) =>
		page.getByRole("button", { name, exact: true });
	const source = "Nguồn hoạt hình Tép";
	for (const tab of [a, b])
		await tab.getByLabel(source).selectOption("library");
	await a
		.getByText("Chọn clip 2D cho khung này", { exact: true })
		.press("Enter");
	const menu = a.getByLabel("Mẫu chuyển động Tép");
	await menu.selectOption("-1");
	await button(a, "Tạo bằng Flow · 1 ảnh còn thiếu").waitFor();
	await menu.selectOption("17");
	assert.equal(await button(a, "Tạo bằng Flow · 1 ảnh còn thiếu").count(), 0);
	await button(a, "Xem ảnh shot 2").click();
	await button(a, "Xem ảnh shot 1").click();
	await a.getByText("Chọn clip 2D cho khung này", { exact: true }).click();
	assert.equal(await menu.inputValue(), "17");
	for (const width of [390, 820, 1440])
		for (const theme of ["light", "dark"]) {
			await a.setViewportSize({ width, height: 900 });
			await a.evaluate((t) => {
				document.documentElement.dataset.theme = t;
			}, theme);
			assert.ok(
				await a.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
				theme + width,
			);
		}
	await button(a, "Dùng 10 clip 2D · 0 credit").click();
	await button(a, "Dừng sau clip này").click();
	release();
	await button(a, "Dùng 9 clip 2D · 0 credit").waitFor();
	assert.equal(
		uploads[0],
		digest(readFileSync("apps/web/public/studio/tep/17.mp4")),
	);
	await button(b, "Dùng 10 clip 2D · 0 credit").click();
	await b.getByText(/đã đổi ở nơi khác/).waitFor();
	assert.equal(uploads.length, 1);
	await button(a, "Dùng 9 clip 2D · 0 credit").click();
	await a.getByText(/10\/10 ảnh/).waitFor({ timeout: 30000 });
	assert.equal(uploads.length, 10);
	assert.deepEqual(
		view.board.sequence.shots.map((s) => s.image.clipDigest),
		uploads,
	);
	assert.ok(view.board.sequence.shots.every((s) => !s.image.approved));
	const approve = "Duyệt ảnh đã tạo trên trang này";
	await button(a, approve).click();
	await a.getByText(/8 đã duyệt/).waitFor();
	await button(a, "Trang sau").click();
	await button(a, approve).click();
	await a.getByText(/10 đã duyệt/).waitFor();
	const reopened = await open();
	await reopened.getByText(/10 đã duyệt/).waitFor();
	await reopened.getByLabel(source).selectOption("library");
	await reopened.getByText(/10 clip thư viện đã dùng/).waitFor();
	await button(reopened, "Tạo lại ảnh bằng Flow").waitFor();
	assert.equal(uploads.length, 10);
	if (process.argv.includes("--render")) {
		const { verifyExport } = await import("./tep-export.mjs");
		await verifyExport(view, images, movies);
	}
	if (process.argv.includes("--vietnamese")) {
		view.board.sequence = structuredClone(plan);
		for (const [i, shot] of view.board.sequence.shots.entries()) {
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
			shot.voiceDigest = digest(pcm);
			voices.set(shot.voiceDigest, pcm);
			shot.durationMs = Math.ceil(pcm.length / 32);
		}
		BoardView.parse(view);
		const vi = await open();
		await button(vi, "Dựng 10 cảnh Tép trên máy").click();
		await vi
			.getByText(/10\/10 ảnh/)
			.or(vi.locator("output").filter({ hasText: /./ }))
			.first()
			.waitFor({ timeout: 180000 });
		assert.equal(await vi.locator("output").textContent(), "");
		await button(vi, approve).click();
		await vi.getByText(/8 đã duyệt/).waitFor();
		await button(vi, "Trang sau").click();
		await button(vi, approve).click();
		await vi.getByText(/10 đã duyệt/).waitFor();
		const { verifyExport } = await import("./tep-export.mjs");
		await verifyExport(view, images, movies, voices);
	}
	if (process.argv.includes("--dynamic")) {
		mkdirSync(".local/tep-test/rig", { recursive: true });
		const base = {
			...plan.shots[0],
			visual: "Tép chỉ tay",
			narration: "Tép chỉ tay.",
		};
		const shots = [3000, 7000, 3000, 11000].map((durationMs) => ({
			...base,
			durationMs,
			id: crypto.randomUUID(),
		}));
		view.board.sequence = {
			...plan,
			source: shots.map((s) => s.narration).join(" "),
			shots,
		};
		const active = await open();
		await active.getByText("Chọn động tác Tép cho khung này").click();
		const select = active.getByLabel("Mẫu chuyển động Tép");
		for (let id = 0; id < 18; id++) {
			await select.selectOption(String(id));
			await active.waitForTimeout(75);
			const preview = active.locator("canvas");
			const raw = await preview.evaluate(
				(c) => c.toDataURL("image/jpeg", 0.92).split(",")[1],
			);
			writeFileSync(
				".local/tep-test/rig/still-" + id + ".jpg",
				Buffer.from(raw, "base64"),
			);
		}
		await button(active, "Dựng 3 cảnh Tép trên máy").click();
		await active
			.getByText(/3\/4 ảnh/)
			.or(active.locator("output").filter({ hasText: /./ }))
			.first()
			.waitFor({ timeout: 90000 });
		assert.equal(await active.locator("output").textContent(), "");
		const rendered = view.board.sequence.shots;
		assert.equal(uploads.length, 12);
		assert.equal(rendered[0].image.clipDigest, rendered[2].image.clipDigest);
		assert.notEqual(rendered[0].image.clipDigest, rendered[1].image.clipDigest);
		assert.equal(rendered[3].image, undefined);
		for (const shot of rendered.slice(0, 2))
			writeFileSync(
				".local/tep-test/rig/point-" + shot.durationMs + ".mp4",
				movies.get(shot.image.clipDigest),
			);
		await button(active, "Xem ảnh shot 4").click();
		await active.getByText(/Chia cảnh này thành/).waitFor();
		console.log(
			"PASS dynamic 18 poses, 3s/7s rendering, cache and long-shot exclusion",
		);
	}
	assert.deepEqual(errors, []);
	console.log(
		"PASS Tép selection, layouts, overrides, stop, resume, stale tab, preserved clips",
	);
} finally {
	await browser.close();
}
