import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const bundle = await build({
	entryPoints: ["apps/web/features/studio/sequence/tep-speech.ts"],
	write: false,
	format: "esm",
});
const { speechTiming } = await import(
	"data:text/javascript;base64," +
		Buffer.from(bundle.outputFiles[0].contents).toString("base64")
);
const nhatPhong = process.argv.includes("--nhat-phong");
const dir = nhatPhong ? ".local/tep-test/nhat-phong/" : ".local/tep-test/";
const log = readFileSync(dir + "word-timing.log", "utf8")
	.trim()
	.split(/\r?\n/);
const cues = JSON.parse(log.at(-1));
const lines = JSON.parse(
	readFileSync("reference/curious-character/dew/lines.json", "utf8"),
);
assert.equal(cues.length, lines.length);
const rows = [];
let start = 0;
for (const [i, cue] of cues.entries()) {
	assert.equal(cue.ordinal, i);
	assert.equal(cue.startMs, start);
	assert.equal(cue.narration, lines[i].join(" "));
	const pcm = nhatPhong
		? readFileSync(dir + "s" + i + ".pcm")
		: execFileSync("ffmpeg", [
				"-v",
				"error",
				"-i",
				dir + "vi/s" + i + ".wav",
				"-af",
				"aresample=16000,apad=pad_len=3200",
				"-ac",
				"1",
				"-f",
				"s16le",
				"pipe:1",
			]);
	assert.equal(Math.ceil(pcm.length / 32), cue.durationMs);
	const { timing } = speechTiming(
		pcm,
		Math.ceil((cue.durationMs * 30) / 1000),
		30,
		cue.narration,
	);
	const starts = timing.flatMap((t, k) =>
		t.first ? [Math.round((k * 1000) / 30)] : [],
	);
	const tokens = cue.narration.split(/\s+/);
	assert.equal(starts.length, tokens.length);
	assert.equal(cue.starts.length, starts.length);
	for (const [j, word] of tokens.entries()) {
		const speech = start + starts[j],
			caption = start + cue.starts[j];
		rows.push({
			scene: i + 1,
			visible: i !== 6 && i !== 7,
			word,
			speech,
			caption,
			delta: speech - caption,
		});
	}
	start += cue.durationMs;
}
function summarize(rows) {
	const sorted = rows.map((r) => Math.abs(r.delta)).sort((a, b) => a - b);
	const pct = (q) => sorted[Math.ceil(q * sorted.length) - 1];
	return {
		count: rows.length,
		medianMs:
			(sorted[Math.floor((rows.length - 1) / 2)] +
				sorted[Math.floor(rows.length / 2)]) /
			2,
		p90Ms: pct(0.9),
		maxMs: sorted.at(-1),
		over100: sorted.filter((x) => x > 100).length,
	};
}
const stats = {
	...summarize(rows),
	onCamera: summarize(rows.filter((r) => r.visible)),
};
console.log(stats);
console.table(
	[...rows].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 8),
);
writeFileSync(dir + "timing.json", JSON.stringify({ stats, rows }, null, 2));

const template = readFileSync("tests/integration/tep-timing.html", "utf8");
writeFileSync(
	dir + "timing.html",
	template
		.replace(
			"tep-karaoke.mp4",
			nhatPhong ? "tep-nhat-phong.mp4" : "tep-karaoke.mp4",
		)
		.replace(
			"CỐC NƯỚC ĐÁ",
			nhatPhong ? "CỐC NƯỚC ĐÁ · NHẬT PHONG" : "CỐC NƯỚC ĐÁ · PIPER",
		)
		.replace("/*TIMING*/", () =>
			JSON.stringify({ stats, rows }).replaceAll("<", "\\u003c"),
		),
);
