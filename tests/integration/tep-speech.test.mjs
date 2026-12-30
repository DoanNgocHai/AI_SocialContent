import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({
	entryPoints: ["apps/web/features/studio/sequence/tep-speech.ts"],
	write: false,
	format: "esm",
});
const { speechMotion, speechTiming } = await import(
	"data:text/javascript;base64," +
		Buffer.from(bundle.outputFiles[0].contents).toString("base64")
);
function voice(text, levels = [0.4]) {
	const pcm = Buffer.alloc(32000);
	for (let i = 0; i < 16000; i++)
		pcm.writeInt16LE(
			Math.round(
				32767 *
					levels[Math.floor((i * levels.length) / 16000)] *
					Math.sin(i * 0.075),
			),
			2 * i,
		);
	return speechMotion(pcm, 30, 30, text);
}
test("Vietnamese vowels use different lip shapes with identical audio", () => {
	assert.ok(voice("tú")[8].spread < -0.9);
	assert.ok(voice("tí")[8].spread > 0.9);
	assert.ok(voice("tá")[8].opening > voice("tí")[8].opening);
	assert.equal(voice("thư")[8].spread, 0);
	assert.equal(voice("mở")[8].spread, 0);
	assert.deepEqual(voice("tú"), voice("TÚ!".normalize("NFD")));
});
test("bilabial consonants close lips and quiet intervals settle", () => {
	assert.equal(voice("ba")[0].opening, 0);
	assert.equal(voice("mẹ")[0].opening, 0);
	assert.equal(voice("Tép")[29].opening, 0);
	assert.ok(voice("phố")[0].opening > 0);
	const track = voice("tí tú", [0.24, 0, 0.36]);
	assert.ok(track[6].spread > 0.9 && track[26].spread < -0.9);
	assert.equal(track[16].opening, 0);
	assert.equal(track[10].nod, 0);
	assert.ok(track[29].nod > 0);
	const strong = voice("tí tú", [0.36, 0, 0.24]);
	assert.ok(strong[16].nod < strong[10].nod);
	assert.ok(voice("im lặng", [0]).every((f) => f.opening === 0 && f.nod === 0));
});
test("very dense narration and punctuation still use a bounded jaw envelope", () => {
	for (const text of ["...", "thử ".repeat(40)]) {
		const frames = voice(text, [0, 0.09, 0.3, 0]);
		assert.ok(frames.some((f) => f.opening > 0));
		assert.ok(
			frames.every((f) => f.opening >= 0 && f.opening <= 1 && f.spread === 0),
		);
	}
});

test("long clause pause separates an isolated interjection from the next word", () => {
	const pcm = Buffer.alloc(32000);
	for (let i = 0; i < 16000; i++)
		if (i < 4800 || i >= 9600)
			pcm.writeInt16LE(Math.round(7000 * Math.sin(i * 0.075)), 2 * i);
	const { timing } = speechTiming(pcm, 30, 30, "Ủa, cốc bị thủng à?");
	assert.equal(timing.filter((t) => t.first).length, 5);
	assert.equal(
		timing.findIndex((t) => t.first && t.word === "coc"),
		18,
	);
	assert.ok(timing.slice(9, 18).every((t) => !t.word));
});
