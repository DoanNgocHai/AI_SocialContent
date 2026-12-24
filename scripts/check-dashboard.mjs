import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
process.loadEnvFile();
const url = new URL("/dashboard", process.env.APP_BASE_URL);
assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
	for (const width of [390, 768, 1440]) {
		for (const colorScheme of ["light", "dark"]) {
			const page = await browser.newPage({
				viewport: { width, height: 844 },
				colorScheme,
			});
			await page.goto(url.href, { waitUntil: "networkidle" });
			await page.locator('h2[data-state="ready"]').waitFor();
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= window.innerWidth,
				),
			);
			await page.keyboard.press("Tab");
			assert.equal(
				await page.evaluate(() => document.activeElement.tagName),
				"BUTTON",
			);
			const updated = page.waitForResponse(
				(r) => r.url().includes("/dashboard") && r.status() === 200,
			);
			await page.keyboard.press("Enter");
			await updated;
			await page.getByRole("button", { name: "Kiểm tra lại" }).waitFor();
			console.log(width, colorScheme, "PASS");
			await page.close();
		}
	}
} finally {
	await browser.close();
}
