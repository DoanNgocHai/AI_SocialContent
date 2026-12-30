import assert from "node:assert/strict";
import { creativePrompt, quickPrompt } from "@ns/contracts";
import {
	imageBrief,
	initialDirection,
	shots,
	splitVisual,
	styles,
	visualText,
} from "../../apps/web/features/studio/flow/scene-direction.ts";

for (const system of [
	creativePrompt("Viết chuyện", false, 6),
	creativePrompt("Sửa ảnh", false, 1),
	quickPrompt,
]) {
	assert.match(system, /Kết quả của hành động trước/);
	assert.match(system, /ảnh đời thường chân thực/);
}
const d = initialDirection();
assert.equal(imageBrief(d, 0, "", ["Private"]), "");
for (const line of [
	"Man in blue",
	"Tall figure ".repeat(50),
	"x".repeat(134) + "🎒" + "y".repeat(498),
	"a".repeat(634),
	"a".repeat(135) + " b",
]) {
	const [head, tail] = splitVisual(line);
	assert.equal(visualText(head, tail), line);
	assert.ok(
		head.length <= 135 &&
			tail.length <= 500 &&
			head.isWellFormed() &&
			tail.isWellFormed(),
	);
}
const lines = [
	"Tôi chọn tấm thẻ màu đỏ.",
	"Chị tôi cũng chọn màu đỏ.",
	"Trong ảnh gốc, chiếc vali lại màu vàng.",
];
const desc =
	"A second red swatch lies beside the first on a wooden table, a closed photo album to the right.";
d.continuity =
	"Two adult sisters in navy and olive shirts, a brown album and a worn oak table, late afternoon window light.";
const privateBrief = imageBrief(d, 1, desc);
assert.ok(lines.every((line) => !privateBrief.includes(line)));
const shared = imageBrief(d, 1, desc, lines);
assert.ok(
	shared.includes(lines[0]) &&
		shared.includes(lines[1]) &&
		!shared.includes(lines[2]),
);
assert.ok(shared.includes(d.continuity) && shared.includes(desc));
let max = 0;
for (const style of Object.keys(styles)) {
	for (const i of shots.keys()) {
		const line = "x".repeat(112);
		const prompt = imageBrief(
			{
				...d,
				style,
				shots: [i, i],
				continuity: "k".repeat(260),
				details: ["", "f".repeat(500)],
			},
			1,
			"a".repeat(135),
			[line, line],
		);
		max = Math.max(max, prompt.length);
		assert.ok(prompt.length <= 1600, style + " " + i + " " + prompt.length);
		assert.ok(
			prompt.includes("f".repeat(500)) && prompt.includes("k".repeat(260)),
		);
	}
}
console.log(
	"PASS story context, privacy, roundtrip, all styles and angles. Max",
	max,
);
