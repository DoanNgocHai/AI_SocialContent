import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export function verifyVietnamese(file, karaoke = false) {
	const decode = (...args) =>
		execFileSync(
			"ffmpeg",
			["-v", "error", "-xerror", "-i", file, ...args, "pipe:1"],
			{ maxBuffer: 4 * 1024 * 1024 },
		);
	const samples = decode("-ac", "1", "-ar", "16000", "-f", "s16le");
	const subs = decode("-map", "0:s:0", "-f", "srt")
		.toString()
		.replace(/<[^>]+>/g, "")
		.replaceAll("\r", "");
	const lines = JSON.parse(
		readFileSync("reference/curious-character/dew/lines.json", "utf8"),
	);
	const cues = subs.trim().split(/\n\n+/);
	assert.equal(cues.length, lines.length);
	const sample = (stamp) => {
		const [h, m, s, ms] = stamp.split(/[:,]/).map(Number);
		return ((h * 3600 + m * 60 + s) * 1000 + ms) * 16;
	};
	if (karaoke) {
		const disposition = execFileSync("ffprobe", [
			"-v",
			"error",
			"-select_streams",
			"s:0",
			"-show_entries",
			"stream_disposition=default",
			"-of",
			"csv=p=0",
			file,
		])
			.toString()
			.trim();
		assert.equal(disposition, "0", "Avoid duplicate captions");
	}
	for (const [i, cue] of cues.entries()) {
		const [, timing, ...words] = cue.split("\n");
		assert.equal(words.join(" "), lines[i].join(" "));
		const [start, end] = timing.split(" --> ").map(sample);
		assert.ok(end > start && end <= samples.length / 2 + 16 * 50);
		if (karaoke) {
			const frames = decode(
				"-ss",
				String(start / 16000),
				"-t",
				String((end - start) / 16000),
				"-vf",
				"fps=8,crop=720:200:0:840,scale=288:80,format=rgb24",
				"-f",
				"rawvideo",
			);
			const step = 288 * 80 * 3,
				positions = new Set();
			for (let offset = 0; offset + step <= frames.length; offset += step) {
				let count = 0,
					x = 0;
				for (let j = offset; j < offset + step; j += 3) {
					if (
						frames[j] > 200 &&
						frames[j + 1] > 188 &&
						frames[j + 1] - frames[j + 2] > 92 &&
						frames[j] - frames[j + 1] < 46
					) {
						count++;
						x += ((j - offset) / 3) % 288;
					}
				}
				if (count > 24) positions.add(Math.floor(x / count / 16));
			}
			assert.ok(
				positions.size >= 3,
				"Missing moving highlights in scene " + (i + 1),
			);
		}
		let sum = 0;
		for (let j = start; j < Math.min(end, samples.length / 2); j++)
			sum += samples.readInt16LE(j * 2) ** 2;
		assert.ok(Math.sqrt(sum / (end - start)) > 32, "Silent scene " + (i + 1));
	}
	if (karaoke) console.log("PASS moving word highlights in all ten scenes");
	console.log(
		"PASS Vietnamese audio and subtitle text across all scenes",
		file,
	);
}
