// Bake silent, reusable shots. No Google assets or voice are included.
const { chromium } = require("playwright-core");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { resolve } = require("node:path");
const fs = require("node:fs");
const dir = resolve("apps/web/public/studio/tep");
const durations = [
	350, 350, 430, 350, 350, 392, 350, 350, 350, 350, 450, 450, 450, 450,
];
async function bake() {
	fs.mkdirSync(dir, { recursive: true });
	const browser = await chromium.launch({ channel: "chrome" });
	try {
		const p = await browser.newPage();
		await p.setContent('<canvas width="720" height="1280"></canvas>');
		for (const src of ["tep.js", "dew/dew.js"])
			await p.addScriptTag({ path: resolve(__dirname, src) });
		await p.evaluate(() => {
			let start = 0;
			window.cues = [264, 256, 429, 311, 300, 392, 292, 298, 299, 344].map(
				(duration) => {
					const shot = {
						start,
						duration,
						level: Array.from(
							{ length: duration },
							(_, i) => 0.06 * Math.max(0, Math.sin(i * 0.35)) ** 2,
						),
					};
					start += duration;
					return shot;
				},
			);
			window.paintShot = (id, t, u) => {
				if (id > 0 && id < 10) {
					const shot = cues[id];
					dew(shot.start + u * shot.duration, true);
				} else {
					c.setTransform(2, 0, 0, 2, 0, 0);
					c.lineCap = c.lineJoin = "round";
					lab(t);
					const cup = id === 0,
						asking = cup || id === 10,
						search = id === 11,
						celebrate = id === 13;
					const pose = asking
						? 0.53 + 0.32 * sin(t * 3)
						: search
							? 0.56 + sin(3 * t) * 0.17
							: 0.48 + 0.45 * sin(4 * t);
					const jump = celebrate
						? Math.max(0, 1 - ((t - 0.83) / 0.33) ** 2) * 56
						: 0;
					const x = cup ? 135 : 201;
					const scale = cup ? 1.03 : 1.19;
					o(x - 17, 444, 98 - jump * 0.6, "#70422e38", null, 0, 10);
					at(x, 444 - 86 * scale - jump, 0, scale, () =>
						mascot(
							t,
							pose,
							search ? 1 : cos(2 * t),
							asking ? -0.14 * cos(t * 3) : 0.08 * sin(3 * t),
							0.6 * Math.max(0, sin(t * 16)),
							search ? glass : null,
						),
					);
					if (asking)
						at(x + 39, 152 + sin(4 * t) * 6, 0.16 * sin(t * 3), 1, () =>
							text("?", 0, 0, 61, ink),
						);
					if (cup) iceGlass(274, 443, 1.06, t, true);
					if (celebrate)
						for (let j = 0; j < 8; j++)
							spark(91 + j * 28, 149 + 50 * sin(j * 4), t - 0.51 - j * 0.13);
				}
				return C.toDataURL("image/jpeg", 0.965).split(",")[1];
			};
		});
		for (const [id, cs] of durations.entries()) {
			const end = Math.round(cs * 0.3);
			const file = resolve(dir, id + ".mp4");
			if (fs.existsSync(file)) throw Error("Asset exists: " + id);
			const proc = spawn(
				"ffmpeg",
				[
					"-v",
					"error",
					"-n",
					"-f",
					"image2pipe",
					"-framerate",
					"30",
					"-c:v",
					"mjpeg",
					"-i",
					"pipe:0",
					"-an",
					"-c:v",
					"libx264",
					"-crf",
					"18",
					"-threads",
					"4",
					"-preset",
					"veryfast",
					"-pix_fmt",
					"yuv420p",
					"-movflags",
					"+faststart",
					file,
				],
				{ stdio: ["pipe", "ignore", "inherit"] },
			);
			const finish = once(proc, "exit");
			for (let k = 0; k < end; k += 10) {
				const data = await p.evaluate(
					([i, k, n]) =>
						Array.from({ length: Math.min(10, n - k) }, (_, j) =>
							window.paintShot(i, (k + j) / 30, (k + j) / n),
						),
					[id, k, end],
				);
				for (const [j, s] of data.entries()) {
					const buf = Buffer.from(s, "base64");
					if (k + j === Math.floor(end * 0.64))
						fs.writeFileSync(resolve(dir, id + ".jpg"), buf, { flag: "wx" });
					if (!proc.stdin.write(buf)) await once(proc.stdin, "drain");
				}
			}
			proc.stdin.end();
			if ((await finish)[0]) throw Error("Encoding failed");
			console.log(id, fs.statSync(file).size);
		}
	} finally {
		await browser.close();
	}
}
bake().catch((e) => {
	console.error(e);
	process.exitCode = 1;
});
