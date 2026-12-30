// Bake silent, reusable shots. No Google assets or voice are included.
const { chromium } = require("playwright-core");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { resolve } = require("node:path");
const fs = require("node:fs");
const mode = process.argv[2];
const preview = mode === "--prototype";
if (![undefined, "--new", "--prototype"].includes(mode))
	throw Error("Use --new or --prototype");
const dir = resolve(
	preview ? ".local/tep-prototype" : "apps/web/public/studio/tep",
);
const durations = [
	350, 350, 430, 350, 350, 392, 350, 350, 350, 350, 450, 450, 450, 450, 450,
	400, 500, 400,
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
					if (id >= 14) {
						const lift = sm(u * 5) * (1 - sm((u - 0.78) * 5));
						const swing = sin(u * 4 * pi),
							pop = Math.max(0, 1 - ((u - 0.32) / 0.15) ** 2);
						const x = id === 17 ? 169 : 193;
						const jump = id === 15 ? 42 * pop : 0;
						const gesture =
							id === 14
								? { right: [53 - 31 * lift, 29 - 49 * lift + 3 * swing] }
								: id === 15
									? {
											left: [-50 - 20 * lift, 34 - 63 * lift],
											right: [53 + 18 * lift, 29 - 64 * lift],
										}
									: id === 16
										? {
												left: [-50 - 25 * lift, 34 - 35 * lift - 15 * swing],
												right: [53 + 22 * lift, 29 - 30 * lift + 15 * swing],
											}
										: {
												right: [53 + 29 * lift, 29 - 44 * lift + 4 * swing],
												point: lift > 0.6,
											};
						o(x - 17, 444, 96 - jump * 0.6, "#70422e38", null, 0, 10);
						at(x, 344 - jump, 0, 1.16, () =>
							mascot(
								t,
								0,
								id === 16 ? -swing : id === 15 ? 0 : lift,
								id === 14
									? -0.21 * lift
									: id === 16
										? 0.13 * swing
										: 0.09 * lift,
								id === 15 ? lift : 0,
								null,
								gesture,
							),
						);
						if (id === 14)
							for (let j = 0; j < 3; j++)
								o(
									245 + j * 22,
									184 - j * 20 + 4 * swing,
									1 + (4 + j * 4) * sm(u * 6 - j),
									ivory,
									ink,
									2,
								);
						if (id === 15)
							for (let j = -1; j <= 1; j++)
								star(
									x + 77 * j,
									120 + 35 * Math.abs(j),
									lift * (1.5 + 0.5 * swing),
									gold,
								);
						if (id === 16) {
							o(105, 294 - 15 * swing, 17 * lift, gold, ink);
							at(281, 294 + 15 * swing, 0.2 * swing, lift, () =>
								box(-15, -15, 30, 30, 4, orange, ink, 3),
							);
						}
						if (id === 17)
							star(314, 316 + 4 * swing, lift * (1.5 + 0.5 * swing), gold);
					} else {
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
				}
				return C.toDataURL("image/jpeg", 0.965).split(",")[1];
			};
		});
		for (const [id, cs] of preview
			? [
					[17, 300],
					[17, 700],
				]
			: durations.entries()) {
			if (mode === "--new" && id < 14) continue;
			const started = performance.now(),
				name = preview ? "point-" + cs * 10 : id;
			const poster = resolve(dir, name + ".jpg");
			if (fs.existsSync(poster)) throw Error("Poster exists: " + poster);
			const end = Math.round(cs * 0.3);
			const file = resolve(dir, name + ".mp4");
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
						fs.writeFileSync(poster, buf, { flag: "wx" });
					if (!proc.stdin.write(buf)) await once(proc.stdin, "drain");
				}
			}
			proc.stdin.end();
			if ((await finish)[0]) throw Error("Encoding failed");
			console.log({
				name,
				bytes: fs.statSync(file).size,
				ms: Math.round(performance.now() - started),
				nodeMaxRSSKiB: process.resourceUsage().maxRSS,
			});
		}
	} finally {
		await browser.close();
	}
}
bake().catch((e) => {
	console.error(e);
	process.exitCode = 1;
});
