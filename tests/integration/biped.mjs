import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const folder = ".local/tep-test/muop-rig/";
mkdirSync(folder, { recursive: true });
const { outputFiles } = await build({
	stdin: {
		contents: `export {frontModel} from "./front-model";export {actions,motion} from "./biped-motion";export {muop,drawMuop} from "./muop-rig";`,
		resolveDir: process.cwd() + "/apps/web/features/studio/sequence",
	},
	bundle: true,
	format: "iife",
	globalName: "art",
	write: false,
});
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage();
	await page.addScriptTag({ content: outputFiles[0].text });
	const data = await page.evaluate(async () => {
		// A second character with long legs and no tail. Only the raster sheet reaches the detector.
		const sheet = document.createElement("canvas");
		sheet.width = 768;
		sheet.height = 1365;
		const c = sheet.getContext("2d", { willReadFrequently: true });
		c.fillStyle = "#fff8eb";
		c.fillRect(0, 0, 768, 1365);
		const blob = () => new Promise((resolve) => sheet.toBlob(resolve));
		let rejected = false;
		try {
			await art.frontModel(await blob());
		} catch {
			rejected = true;
		}
		if (!rejected) throw Error("empty sheet");
		const ink = "#20283f",
			blue = "#42c9c3",
			light = "#a4f8e6",
			gold = "#ffae42",
			white = "#fff4d7";
		function block(x, y, w, h, r, fill, stroke = 4) {
			c.beginPath();
			c.roundRect(x, y, w, h, r);
			c.fillStyle = fill;
			c.fill();
			if (stroke) {
				c.lineWidth = stroke;
				c.strokeStyle = ink;
				c.stroke();
			}
		}
		for (const x of [146, 210]) {
			block(x, 297, 28, 104, 12, blue);
			block(x - 3, 342, 34, 14, 6, ink);
			block(x - 10, 386, 48, 30, 13, gold);
			block(x - 11, 406, 50, 11, 5, ink, 0);
		}
		block(173, 131, 38, 92, 8, blue);
		block(175, 154, 34, 7, 2, ink, 0);
		block(86, 178, 212, 35, 15, ink);
		for (const x of [87, 269]) {
			block(x, 180, 28, 112, 14, blue);
			block(x - 3, 230, 34, 22, 10, ink);
			block(x + 7, 234, 14, 14, 7, light, 0);
			block(x - 6, 272, 40, 38, 16, gold);
			block(x + 5, 279, 16, 5, 2, white, 0);
		}
		block(126, 173, 132, 149, 36, blue);
		block(134, 183, 116, 119, 30, light, 0);
		block(146, 203, 92, 57, 16, ink);
		block(156, 217, 32, 7, 3, gold, 0);
		for (const x of [156, 180, 204]) block(x, 236, 17, 7, 3, blue, 0);
		block(176, 272, 32, 16, 8, gold);
		block(187, 38, 10, 35, 5, ink);
		block(180, 22, 24, 24, 12, gold);
		block(86, 81, 212, 43, 18, gold);
		block(98, 51, 188, 103, 34, blue);
		block(106, 57, 172, 82, 30, light, 0);
		block(117, 67, 150, 72, 25, white);
		for (const x of [150, 234]) {
			block(x - 10, 84, 20, 25, 10, ink, 0);
			block(x - 4, 87, 6, 6, 3, "white", 0);
		}
		c.beginPath();
		c.moveTo(180, 113);
		c.quadraticCurveTo(192, 126, 204, 113);
		c.strokeStyle = ink;
		c.lineWidth = 4;
		c.stroke();
		const input = await blob();
		const front = await art.frontModel(input);
		const bad = structuredClone(front.model);
		bad.points[1][1] = 420;
		if (front.valid(bad)) throw Error("invalid neck");
		const draw = front.prepare(front.model);
		const make = () => {
			const n = document.createElement("canvas");
			n.width = 480;
			n.height = 560;
			return n.getContext("2d", { willReadFrequently: true });
		};
		const a = make(),
			b = make(),
			pair = make();
		pair.canvas.width = 960;
		window.frame = (action, t) => {
			const pose = art.motion(action, t);
			art.drawMuop(a, art.muop, pose);
			const joints = draw(b, art.motion(action, t, front.scale), -1);
			if (joints.length !== 10 || !joints.flat().every(Number.isFinite))
				throw Error("joints");
			pair.drawImage(a.canvas, 0, 0);
			pair.drawImage(b.canvas, 480, 0);
			return pair.canvas.toDataURL().split(",")[1];
		};
		// Bound the full wave, including subframes between the comparison stills.
		let soles;
		for (let i = 0; i <= 180; i++) {
			const joints = draw(b, art.motion("wave", i / 30, front.scale), -1);
			const pixels = b.getImageData(180, 409, 120, 40).data;
			if (!soles) {
				soles = pixels;
				if (!pixels.some((v) => v < 50)) throw Error("missing soles");
			}
			if (pixels.some((v, k) => v !== soles[k]))
				throw Error("sliding feet " + i);
			if (i === 60 && joints[5][1] >= joints[4][1] + 30)
				throw Error("arm not lifted");
		}
		for (const action of Object.keys(art.actions)) {
			const start = window.frame(action, 0);
			if (start !== window.frame(action, 6)) throw Error("loop " + action);
			if (action === "rest") continue;
			const t = action === "blink" ? 0.7 : 2;
			window.frame(action, 0);
			const initial = [a, b].map((ctx) => ctx.canvas.toDataURL());
			window.frame(action, t);
			if ([a, b].some((ctx, i) => ctx.canvas.toDataURL() === initial[i]))
				throw Error("static " + action);
		}
		return {
			points: front.model.points,
			sheet: sheet.toDataURL().split(",")[1],
		};
	});
	assert.ok(
		Math.abs(data.points[8][0] - 150) < 5 &&
			Math.abs(data.points[9][0] - 234) < 5,
	);
	assert.ok(Math.abs(data.points[5][1] - 241) < 12);
	assert.ok(data.points[1][1] > 150 && data.points[1][1] < 175);
	writeFileSync(folder + "robot-sheet.png", Buffer.from(data.sheet, "base64"));
	const frame = async (action, t) =>
		Buffer.from(
			await page.evaluate(
				([action, t]) => window.frame(action, t),
				[action, t],
			),
			"base64",
		);
	for (const [action, t] of [
		["rest", 0],
		["blink", 0.7],
		["tilt", 1.8],
		["wave", 2.12],
		["raise", 2],
		["point", 2],
	])
		writeFileSync(folder + action + ".png", await frame(action, t));
	if (process.argv.includes("--video")) {
		const ff = spawn(
			"ffmpeg",
			[
				"-v",
				"error",
				"-y",
				"-f",
				"image2pipe",
				"-framerate",
				"30",
				"-i",
				"pipe:0",
				"-an",
				"-c:v",
				"libx264",
				"-crf",
				"16",
				"-pix_fmt",
				"yuv420p",
				"-movflags",
				"+faststart",
				folder + "shared.mp4",
			],
			{ stdio: ["pipe", "ignore", "inherit"] },
		);
		const done = once(ff, "close");
		for (let i = 0; i < 180; i++)
			if (!ff.stdin.write(await frame("wave", i / 30)))
				await once(ff.stdin, "drain");
		ff.stdin.end();
		assert.equal((await done)[0], 0);
	}
	console.log(
		"PASS two bipeds, eye and body landmarks, shared actions, loop and invalid inputs",
	);
} finally {
	await browser.close();
}
