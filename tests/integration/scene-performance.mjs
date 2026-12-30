import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const voice = Buffer.alloc(32000, 42);
const digest = createHash("sha256").update(voice).digest("hex");
const shot = {
	scene: "Giọt nước",
	motion: "Point. Show the cup.",
	durationMs: 1000,
	voiceDigest: digest,
	characters: ["a"],
	narration: "Nhìn kỹ nhé.",
};
const stage = {
	lead: "a",
	path: "workspace/board/test",
	apiBase: "http://localhost",
	shots: [
		{ ...shot, id: "one" },
		{ ...shot, id: "two", motion: "Tilt. Look up." },
		{ ...shot, id: "empty", characters: [] },
	],
};
const { outputFiles } = await build({
	stdin: {
		contents:
			'import {createRoot} from "react-dom/client";import {RigEditor} from "./features/studio/sequence/rig-panel";createRoot(document.getElementById("app")).render(<RigEditor storage="test" stage={' +
			JSON.stringify(stage) +
			"}/>);",
		loader: "tsx",
		resolveDir: process.cwd() + "/apps/web",
	},
	jsx: "automatic",
	bundle: true,
	define: { "process.env.NODE_ENV": '"production"' },
	outdir: "out",
	write: false,
});
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage();
	page.setDefaultTimeout(6000);
	let valid = false;
	await page.route("**/*", (r) => {
		if (r.request().url() === "http://localhost/")
			return r.fulfill({
				contentType: "text/html",
				body: "<div id='app'></div>",
			});
		if (
			r.request().url() ===
			"http://localhost/api/v1/workspace/board/test/voice/" + digest
		)
			return r.fulfill({
				json: {
					data: (valid ? voice : Buffer.alloc(32000)).toString("base64"),
				},
			});
		return r.abort();
	});
	const select = page.getByLabel("Khung theo kịch bản"),
		action = page.getByLabel("Động tác của khung");
	async function open() {
		await page.goto("http://localhost/");
		await page.addScriptTag({
			content: outputFiles.find((f) => f.path.endsWith(".js")).text,
		});
		await page.getByText(/Khẩu hình và xuất/).click();
		await select.selectOption("one");
	}
	await open();
	assert.match(
		await action.locator("option").first().textContent(),
		/Chỉ hướng/,
	);
	await action.selectOption("wave");
	await select.selectOption("two");
	assert.equal(await action.inputValue(), "");
	assert.match(
		await action.locator("option").first().textContent(),
		/Nghiêng đầu/,
	);
	await select.selectOption("empty");
	assert.equal(await action.count(), 0);
	await open();
	assert.equal(await action.inputValue(), "wave");
	const button = page.getByText("Dùng giọng của khung");
	await button.click();
	await page.getByText(/Bản thu không khớp/).waitFor();
	valid = true;
	await button.click();
	await page.locator("audio").waitFor();
	await page.getByText("Duyệt khẩu hình và động tác").click();
	await select.selectOption("two");
	assert.equal(await page.locator("audio").count(), 0);
	console.log(
		"PASS shot directions, persisted override, no cast, audio integrity and stale review",
	);
} finally {
	await browser.close();
}
