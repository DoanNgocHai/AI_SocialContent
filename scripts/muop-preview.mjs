import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const dir = ".local/tep-test/muop-rig";
mkdirSync(dir, { recursive: true });
const pair = process.argv.includes("--pair");
const { outputFiles } = await build({
	stdin: {
		contents: pair
			? `import {createRoot} from "react-dom/client";import {RigEditor,RigPanel} from "./features/studio/sequence/rig-panel";const sheet=new Blob([Uint8Array.from(atob("${readFileSync(dir + "/robot-sheet.png", "base64")}"),c=>c.charCodeAt(0))],{type:"image/png"});createRoot(document.getElementById("app")).render(<><RigEditor storage="muop-offline-v1"/><h2>Robot · Mẫu thử tách lớp tự động</h2><RigPanel sheet={sheet} scope="demo" name="Robot"/></>);`
			: `import {createRoot} from "react-dom/client";import {RigEditor} from "./features/studio/sequence/rig-panel";createRoot(document.getElementById('app')).render(<RigEditor storage="muop-offline-v1"/>)`,
		loader: "tsx",
		resolveDir: process.cwd() + "/apps/web",
	},
	bundle: true,
	jsx: "automatic",
	define: { "process.env.NODE_ENV": '"production"' },
	outdir: "out",
	minify: true,
	write: false,
});
const dest = dir + (pair ? "/shared.html" : "/muop.html");
const style = outputFiles.find((f) => f.path.endsWith(".css")).text;
const code = outputFiles
	.find((f) => f.path.endsWith(".js"))
	.text.replaceAll("</script>", "<\\/script>");
writeFileSync(
	dest,
	`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mướp · Xưởng chuyển động</title>
<style>${style}
*{box-sizing:border-box}body{margin:0;color:#1a2940;background:#f3f2ed;font:15px system-ui;--text:#263750;--soft:white}
main{margin:4vh auto;padding:20px;width:min(100%,960px)}h1{font-size:clamp(26px,4vw,40px);margin:8px 0 26px;letter-spacing:-1px}header{color:#116559;letter-spacing:2px;font-size:11px;font-weight:800}#app section{padding:24px;box-shadow:0 8px 36px #29385112;gap:15px}#app strong{font-size:18px}button,select{border:1px solid #c9d3de;border-radius:10px;font:inherit;padding:10px;color:#223651;background:white;cursor:pointer}button:not(.secondary){background:#145e56;color:white;border-color:#145e56}button:hover{filter:brightness(.92)}input{accent-color:#157968;cursor:pointer}label{font-weight:600}footer{line-height:1.6;margin:20px 0;color:#4c6070;font-size:14px}
@media(min-width:760px){#app section{grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:30px}#app canvas{grid-column:1;grid-row:1/span 10}#app section>*:not(canvas){grid-column:2}}
</style><main><header>NEXTSOCIAL　 /　 THỬ CHUYỂN ĐỘNG 2D</header><h1>${pair ? "Mướp và Robot" : "Mướp vẫy chào"}</h1><div id="app"></div><footer>Bấm Thử chuyển động để xem vòng lặp 6 giây. Dừng ở tư thế cần sửa, chọn khớp rồi điều chỉnh hai thanh trượt. Các bản lưu chỉ có trên trình duyệt này.</footer></main><script>${code}</script></html>`,
);
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage();
	page.setDefaultTimeout(6000);
	await page.goto(pathToFileURL(dest).href);
	const first = page.getByRole("region", { name: "Bộ xương Mướp" });
	await first.getByText("Thử chuyển động", { exact: true }).click();
	await page.waitForTimeout(350);
	await first.getByText("Dừng thử").click();
	await first.getByLabel("Khớp cần chỉnh").selectOption("4");
	await first.getByRole("slider").nth(1).press("ArrowRight");
	await first.getByText("Lưu bộ khớp").click();
	await page.reload();
	await first.getByLabel("Khớp cần chỉnh").selectOption("4");
	assert.equal(await first.getByRole("slider").nth(1).inputValue(), "244");
	if (pair) {
		const robot = page.getByRole("region", { name: "Bộ xương Robot" });
		await robot.getByLabel("Động tác").selectOption("raise");
		await robot.getByRole("slider").first().press("End");
		await robot.getByLabel("Khớp cần chỉnh").selectOption("8");
		await robot.getByRole("slider").nth(1).press("ArrowRight");
		await robot.getByText("Lưu bộ khớp").click();
		await page.reload();
		await robot.getByLabel("Khớp cần chỉnh").selectOption("8");
		assert.equal(await robot.getByRole("slider").nth(1).inputValue(), "150");
		await first.getByLabel("Khớp cần chỉnh").selectOption("4");
		assert.equal(await first.getByRole("slider").nth(1).inputValue(), "244");
		console.log("PASS separate Mướp and Robot joints after reload");
	}
	for (const width of [390, 820, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		assert.ok(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
		);
		await page.screenshot({
			path: dir + "/panel-" + width + ".png",
			fullPage: true,
		});
	}
	console.log(
		"PASS standalone play, edit, persistence, 3 widths",
		readFileSync(dest).length,
	);
} finally {
	await browser.close();
}
