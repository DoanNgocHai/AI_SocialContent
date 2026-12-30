import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { curiousCast, imageDirection, Sequence } from "@ns/contracts";

const dest = resolve(".local/exports/curious-character");
const series = JSON.parse(
	readFileSync(new URL("./series.json", import.meta.url)),
);
const image = readFileSync(resolve(dest, "tep-portrait.jpg"));
const digest = createHash("sha256").update(image).digest("hex");
series.characters[0].portrait = digest;
export function pilot(episode, rows) {
	const shots = rows.map(([scene, narration, visual, motion], index) => ({
		id: "abca999a-3515-43aa-856d-0000000000" + episode + (index + 1),
		chapter: "Tập " + episode,
		scene,
		narration,
		visual,
		motion,
		durationMs: 10000,
		...curiousCast(series, visual),
	}));
	const plan = Sequence.parse({
		pace: 3,
		series,
		source: shots.map((s) => s.narration).join(" "),
		shots,
	});
	const prompt =
		"Create a NEW shot. Match only identity and wardrobe. Recompose the camera angle, pose and props to follow the First frame instruction.\n" +
		imageDirection(plan, 0);
	assert.ok(prompt.length <= 1600 && !prompt.includes(digest));
	assert.equal(plan.shots[0].characters[0], series.characters[0].id);
	assert.ok(plan.shots.some((s) => s.characters.length === 0));
	return { plan, prompt };
}
const episodes = JSON.parse(
	readFileSync(new URL("./episodes.json", import.meta.url)),
);
for (const [i, rows] of episodes.entries()) {
	const folder = resolve(dest, "pilot-0" + (i + 1));
	const { plan, prompt } = pilot(i + 1, rows);
	mkdirSync(folder, { recursive: true });
	writeFileSync(
		resolve(folder, "storyboard.json"),
		JSON.stringify(plan, null, 2),
		{ flag: "wx" },
	);
	writeFileSync(resolve(folder, "prompt.txt"), prompt, { flag: "wx" });
	console.log(plan.shots[0].chapter, prompt.length, plan.shots.length, "shots");
}
