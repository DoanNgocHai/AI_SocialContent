import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const folder = ".local/tep-test/muop-rig/";
mkdirSync(folder, { recursive: true });
const { outputFiles } = await build({
	entryPoints: ["apps/web/features/studio/sequence/muop-rig.ts"],
	bundle: true,
	format: "iife",
	globalName: "art",
	write: false,
});
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage();
	await page.setContent("<canvas width=720 height=960></canvas>");
	await page.addScriptTag({ content: outputFiles[0].text });
	const frame = async (t) =>
		Buffer.from(
			await page.evaluate((t) => {
				const canvas = document.querySelector("canvas");
				const c = canvas.getContext("2d", { willReadFrequently: true }),
					p = art.samplePose(t);
				const joints = art.drawMuop(c, art.muop, p);
				if (joints.length !== 9 || !joints.flat().every(Number.isFinite))
					throw Error("joints");
				return canvas.toDataURL().split(",")[1];
			}, t),
			"base64",
		);
	for (const t of [0, 0.7, 1.4, 1.78, 2, 2.12, 4.5])
		writeFileSync(folder + t + ".png", await frame(t));
	assert.ok((await frame(0)).equals(await frame(6)));
	assert.ok(!(await frame(0)).equals(await frame(2)));
	await page.evaluate(() => {
		const c = document.querySelector("canvas").getContext("2d");
		const robot = {
			version: 1,
			points: [
				[60, 100],
				[60, 42],
				[32, 50],
				[18, 68],
				[88, 50],
				[102, 68],
				[48, 110],
				[72, 110],
			],
		};
		for (let i = 0; i <= 180; i++) {
			const layers = [];
			const points = art.skeleton(
				c,
				robot,
				art.samplePose(i / 30, 0.5),
				(part) => layers.push(part),
			);
			if (
				points.length !== 8 ||
				layers.includes(8) ||
				!points.flat().every(Number.isFinite) ||
				points.slice(6).flat().join() !== "48,110,72,110"
			)
				throw Error("tailless biped at frame " + i);
		}
		let prev, feet;
		for (let i = 0; i <= 180; i++) {
			const pose = art.samplePose(i / 30);
			art.drawMuop(c, art.muop, pose);
			// Ignore antialiasing at the moving ankle. Measure each sole's dark outline.
			const resting = [240, 365].flatMap((x) => {
				const pixels = c.getImageData(x, 736, 110, 23).data;
				let l = 110,
					r = -1,
					b = -1;
				for (let j = 0; j < pixels.length; j += 4)
					if (pixels[j] < 110) {
						const u = (j / 4) % 110;
						l = Math.min(l, u);
						r = Math.max(r, u);
						b = Math.floor(j / 440);
					}
				if (r - l < 65 || b < 15) throw Error("missing foot " + [l, r, b]);
				return [l, r, b];
			});
			if (feet && resting.some((v, k) => Math.abs(v - feet[k]) > 1))
				throw Error("foot motion at " + i);
			feet ??= resting;
			if (
				prev &&
				Math.max(...pose.angles.map((a, n) => Math.abs(a - prev[n]))) > 8
			)
				throw Error("abrupt joint rotation at " + i);
			prev = pose.angles;
		}
	});
	console.log("PASS 181 poses, locked feet, bounded joint motion and loop");
	if (process.argv.includes("--video")) {
		const dest = folder + "muop-v2.mp4";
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
				"15",
				"-pix_fmt",
				"yuv420p",
				"-movflags",
				"+faststart",
				dest,
			],
			{ stdio: ["pipe", "ignore", "inherit"] },
		);
		const done = once(ff, "close");
		for (let i = 0; i < 180; i++)
			if (!ff.stdin.write(await frame(i / 30))) await once(ff.stdin, "drain");
		ff.stdin.end();
		assert.equal((await done)[0], 0);
		const probe = JSON.parse(
			execFileSync("ffprobe", [
				"-v",
				"error",
				"-show_entries",
				"stream=codec_name,width,height,duration,nb_frames",
				"-of",
				"json",
				dest,
			]),
		);
		assert.equal(probe.streams[0].nb_frames, "180");
		console.log(probe.streams[0]);
	}
} finally {
	await browser.close();
}
