// Offline editorial animatics. Node 24, playwright-core, Chrome and ffmpeg.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { examples } from "../../apps/web/features/studio/board/mandela.ts";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const dir = ".local/mandela";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
	const page = await browser.newPage();
	await page.evaluate(() => {
		const canvas = document.createElement("canvas");
		canvas.width = 720;
		canvas.height = 1280;
		const c = canvas.getContext("2d");
		function rect(x, y, w, h, r, color) {
			c.fillStyle = color;
			c.beginPath();
			c.roundRect(x, y, w, h, r);
			c.fill();
		}
		function label(s, x, y, size, color, bold = 650) {
			c.font = bold + " " + size + "px Segoe UI";
			c.fillStyle = color;
			c.fillText(s, x, y);
		}
		function disk(x, y, r, fill) {
			c.fillStyle = fill;
			c.beginPath();
			c.arc(x, y, r, 0, Math.PI * 2);
			c.fill();
		}
		function shadow() {
			c.shadowColor = "#0007";
			c.shadowBlur = 28;
			c.shadowOffsetY = 18;
		}
		function print(back) {
			c.save();
			shadow();
			rect(-214, -179, 428, 358, 5, "#fff6e3");
			c.restore();
			if (back) {
				rect(-200, -165, 400, 330, 4, "#e7d7bb");
				disk(0, 0, 54, "#982f30");
				disk(0, 0, 46, "#b23939");
				label("?", -17, 22, 64, "#ffdaae");
				return;
			}
			rect(-196, -161, 392, 304, 1, "#a1c6c7");
			disk(121, -107, 29, "#fff0bf");
			for (let i = -195; i < 196; i += 72) {
				rect(i, -161, 8, 189, 0, "#426369");
				rect(i, -74, Math.min(65, 196 - i), 4, 1, "#628488");
			}
			rect(-196, -161, 392, 18, 0, "#273f47");
			rect(-196, 24, 392, 119, 0, "#637875");
			for (let i = -1; i < 2; i += 2)
				rect(i * 141 - 10, 25, 20, 108, 3, "#263643");
			for (let j = 0; j < 3; j++)
				rect(-179, 23 + j * 15, 358, 13, 3, j === 0 ? "#e39a64" : "#874832");
			rect(-43, -108, 86, 40, 10, "#502f22");
			rect(-30, -97, 60, 32, 4, "#9abcbc");
			rect(-113, -76, 226, 110, 16, "#60361d");
			rect(-113, -81, 226, 110, 16, "#f4b62e");
			rect(-106, -74, 212, 6, 3, "#ffe083");
			for (const i of [-76, 62]) {
				rect(i, -81, 14, 110, 2, "#85442a");
				rect(i - 4, -31, 22, 19, 4, "#f8db87");
				rect(i, -26, 14, 9, 1, "#6e341b");
			}
			rect(-24, -36, 48, 19, 6, "#935526");
		}
		function card(x, y, a, col, who) {
			c.save();
			c.translate(x, y);
			c.rotate(a);
			shadow();
			rect(-85, -103, 170, 206, 7, "#fff4dd");
			c.shadowColor = "transparent";
			rect(-75, -93, 150, 145, 4, col);
			label(who, -62, 87, 26, "#272730");
			c.restore();
		}
		window.draw = (name, shot, i, t, id) => {
			const accent = ["#ffc678", "#84e4c1", "#b4c5ff"][id];
			const ink = ["#211821", "#0e272a", "#182139"][id];
			const { frame: f, narration, point } = shot;
			const u = Math.min(1, t * 3);
			const ease = u * u * (3 - 2 * u);
			rect(0, 0, 720, 1280, 0, ink);
			label("HIỆU ỨNG MANDELA", 48, 76, 27, accent);
			label("0" + (i + 1) + "  /  06", 568, 76, 25, "#fff5de");
			label(name, 46, 154, 50, "#fff5de", 750);
			c.save();
			c.beginPath();
			c.roundRect(35, 201, 650, 619, 30);
			c.clip();
			const g = c.createLinearGradient(0, 201, 720, 810);
			g.addColorStop(0, "#b5754f");
			g.addColorStop(1, "#48251e");
			rect(0, 190, 720, 660, 0, g);
			for (let j = 0; j < 70; j++) {
				rect(0, 200 + j * 10, 720, j % 12 ? 1 : 4, 0, "#22100722");
			}
			c.translate(360, 500);
			const z = (f === "detail" ? 1.48 : 1) + 0.08 * t;
			c.scale(z, z);
			c.rotate(-0.06 + 0.05 * t);
			if (f === "independent") {
				rect(-6, -240, 12, 480, 6, "#d2a777");
				for (const x of [-143, 143]) {
					rect(x - 85, -170, 170, 208, 10, "#f6e2c4");
					label(x < 0 ? "LAN" : "MINH", x - 38, 95, 25, "#fff");
				}
			} else if (f === "two" || f === "different") {
				card(-119, -5, -0.08, "#ca3936", "LAN");
				card(
					122,
					280 - 280 * ease,
					0.08,
					f === "two" ? "#ca3936" : "#2d68b5",
					"MINH",
				);
			} else if (f === "talk") {
				disk(-193, 128, 48, "#286f6f");
				disk(193, 128, 48, "#a5472d");
				card(105 - 210 * t, -62, 0.08, "#ca3936", "GỢI Ý");
			} else {
				if (f === "turn") {
					c.save();
					c.scale(Math.max(0.015, Math.abs(Math.cos(ease * Math.PI))), 1);
					print(ease < 0.5);
					c.restore();
				} else print(f === "hidden" || f === "one");
				if (f === "turn" || f === "check") {
					c.save();
					c.scale(0.68, 0.68);
					card(-268, 201, -0.12, "#ca3936", "LAN");
					if (id !== 1 || f === "check")
						card(268, 201, 0.12, f === "check" ? "#2d68b5" : "#ca3936", "MINH");
					c.restore();
				}
				if (f === "one") card(-330 + 180 * ease, 117, -0.11, "#ca3936", "LAN");
				if (f === "detail") card(-198, 170, 0.06, "#ca3936", "LAN");
				if (f === "source") {
					rect(-235, 300 - 211 * ease, 470, 140, 5, "#fff2cc99");
					label("ẢNH GỐC", -63, 383 - 211 * ease, 25, ink);
				}
				if (f === "check") {
					const x = 122 - 190 * t;
					c.save();
					c.translate(x, -22);
					c.rotate(-0.45);
					rect(-12, 80, 24, 164, 9, "#241e20");
					disk(0, 0, 103, "#302c30");
					disk(0, 0, 94, "#a7d4da");
					c.beginPath();
					c.arc(0, 0, 93, 0, 2 * Math.PI);
					c.clip();
					c.rotate(0.45);
					c.scale(1.4, 1.4);
					c.translate(-x, 22);
					print(false);
					c.restore();
				}
			}
			c.restore();
			label(point, 48, 888, 30, accent);
			let line = "",
				y = 957;
			c.font = "600 37px Segoe UI";
			for (const word of narration.split(" ")) {
				const next = line ? line + " " + word : word;
				if (c.measureText(next).width > 622) {
					label(line, 48, y, 37, "#fff9ea", 600);
					y += 52;
					line = word;
				} else line = next;
			}
			if (y > 1166) throw Error(narration);
			label(line, 48, y, 37, "#fff9ea", 600);
			label("MINH HỌA HƯ CẤU    /    NEXTSOCIAL", 48, 1221, 20, accent);
			rect(48, 1245, 624, 5, 2, "#ffffff33");
			rect(48, 1245, (624 * (i + t)) / 6, 5, 2, accent);
			return canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
		};
	});
	for (const [id, [name, sample]] of Object.entries(examples).entries()) {
		const base = dir + "/" + ["bi-an", "kien-thuc", "giai-thich"][id];
		const cmd = spawn(
			"ffmpeg",
			[
				"-loglevel",
				"error",
				"-y",
				"-f",
				"image2pipe",
				"-framerate",
				"12",
				"-vcodec",
				"mjpeg",
				"-i",
				"pipe:0",
				"-c:v",
				"libx264",
				"-preset",
				"veryfast",
				"-crf",
				"18",
				"-pix_fmt",
				"yuv420p",
				"-movflags",
				"+faststart",
				base + ".mp4",
			],
			{ stdio: ["pipe", "ignore", "inherit"], windowsHide: true },
		);
		const done = once(cmd, "close");
		for (const [i, shot] of sample.shots.entries()) {
			assert.ok(shot.narration.length <= 112);
			for (let n = 0; n < 120; n++) {
				const bytes = Buffer.from(
					await page.evaluate(
						(args) => window.draw(...args),
						[name, shot, i, n / 119, id],
					),
					"base64",
				);
				if (n === 85) await writeFile(base + "-" + (i + 1) + ".jpg", bytes);
				if (!cmd.stdin.write(bytes)) await once(cmd.stdin, "drain");
			}
		}
		cmd.stdin.end();
		assert.equal((await done)[0], 0);
		console.log("PASS", base);
	}
} finally {
	await browser.close();
}
