import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
	const page = await browser.newPage({ offline: true, permissions: [] });
	page.setDefaultTimeout(6000);
	const errors = [],
		network = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("request", (r) => {
		if (/^https?:/.test(r.url())) network.push(r.url());
	});
	await page.goto(pathToFileURL(resolve(".local/flow-trial/index.html")).href);
	for (const width of [390, 768, 1440]) {
		await page.setViewportSize({ width, height: 1080 });
		assert.ok(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
		);
	}
	const keys = new Set();
	for (let i = 0; i < 6; i++) {
		await page.locator("nav button").nth(i).click();
		assert.equal(
			await page.locator("#frame").evaluate((el) => el.naturalWidth),
			720,
		);
		for (const choice of ["0", "1"]) {
			await page.selectOption("#model", choice);
			keys.add(await page.textContent("#key"));
		}
	}
	assert.equal(keys.size, 12);
	assert.match(await page.textContent("#total"), /48/);
	await page.selectOption("#model", "0");
	await page.locator("nav button").nth(0).click();
	assert.equal(await page.inputValue("#model"), "1");
	assert.match(await page.textContent("#total"), /50/);
	const download = page.waitForEvent("download");
	await page.click("#download");
	assert.equal((await download).suggestedFilename(), "scene-01.png");
	await page.click("#copy");
	await page.locator("output:not(:empty)").waitFor();
	await page.setInputFiles("#file", ".local/ai/coffee.mp4");
	await page.waitForFunction(
		() => document.querySelector("video").duration === 60,
	);
	await page.click("#still");
	assert.ok(await page.locator("#frame").isVisible());
	assert.deepEqual(network, []);
	assert.deepEqual(errors, []);
	await page.reload();
	await page.screenshot({ path: ".local/flow-trial/screen.jpg", quality: 80 });
	console.log(
		"PASS 12 choices, 3 layouts, model selection, PNG, copy UI, MP4 preview, no HTTP requests",
	);
} finally {
	await browser.close();
}
