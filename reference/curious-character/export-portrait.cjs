// Export the original rig without the set, props, captions or motion blur.
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const path = require("node:path");
async function exportPortrait() {
	const dest = path.resolve(
		process.argv[2] || ".local/exports/curious-character/tep-portrait.jpg",
	);
	if (!dest.endsWith(".jpg") || fs.existsSync(dest))
		throw Error("Expected an unused .jpg path");
	const browser = await chromium.launch({ channel: "chrome", headless: true });
	try {
		const page = await browser.newPage();
		await page.setContent('<canvas width="720" height="1280"></canvas>');
		await page.addScriptTag({ path: path.join(__dirname, "tep.js") });
		const data = await page.evaluate(() => {
			c.setTransform(2, 0, 0, 2, 0, 0);
			c.lineJoin = c.lineCap = "round";
			c.fillStyle = "#fffaf0";
			c.fillRect(0, 0, 360, 640);
			at(215, 340, 0, 1.47, () => mascot(0, 0.44, 0.2, -0.05, -1, null));
			return C.toDataURL("image/jpeg", 0.95).split(",")[1];
		});
		if (data.length > 320000) throw Error("Reference exceeds Flow limit");
		fs.mkdirSync(path.dirname(dest), { recursive: true });
		fs.writeFileSync(dest, Buffer.from(data, "base64"), { flag: "wx" });
	} finally {
		await browser.close();
	}
}
exportPortrait().catch((e) => {
	console.error(e);
	process.exitCode = 1;
});
