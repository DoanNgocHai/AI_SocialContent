import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { Sequence } from "@ns/contracts";

const dir = resolve(".local/exports/curious-character");
const read = (name) => readFileSync(resolve(dir, name));
const portrait = read("tep-portrait.jpg");
const hash = (buf) => createHash("sha256").update(buf).digest("hex");
const escapeHtml = (s) =>
	s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const results = [1, 2].map((i) => {
	const folder = "pilot-0" + i;
	const plan = Sequence.parse(JSON.parse(read(folder + "/storyboard.json")));
	const frame = read(folder + "/image.png");
	assert.equal(frame.subarray(1, 4).toString(), "PNG");
	assert.equal(hash(read(folder + "/frame.jpg")), hash(portrait));
	assert.equal(plan.series.characters[0].portrait, hash(portrait));
	assert.equal(plan.shots.length, 6);
	return { plan, folder, digest: hash(frame) };
});
assert.notEqual(results[0].digest, results[1].digest);
const titles = [
	"Tép · Mẫu gốc",
	"01 · Vì sao trời xanh?",
	"02 · Cốc đá bị rò?",
];
const gallery = [
	"tep-portrait.jpg",
	...results.map((r) => r.folder + "/image.png"),
]
	.map(
		(src, i) =>
			"<figure><figcaption>" +
			titles[i] +
			'</figcaption><a href="' +
			src +
			'"><img alt="' +
			titles[i] +
			'" src="' +
			src +
			'"></a></figure>',
	)
	.join("");
const scripts = results
	.map(
		({ plan }, i) =>
			"<details><summary>" +
			titles[i + 1] +
			" · 6 cảnh</summary>" +
			plan.shots
				.map(
					(s, j) =>
						"<section><strong>" +
						j * 10 +
						"–" +
						(j + 1) * 10 +
						"s · " +
						escapeHtml(s.scene) +
						"</strong><p>" +
						escapeHtml(s.narration) +
						"</p><small>" +
						escapeHtml(s.motion) +
						"</small></section>",
				)
				.join("") +
			"</details>",
	)
	.join("");
const html =
	'<!doctype html><html lang="vi"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tép khám phá</title><style>body{font:16px/1.5 Segoe UI,sans-serif;color:#103447;background:#f6faf8;max-width:960px;margin:auto;padding:24px}h1{margin:0;letter-spacing:-1px}p{margin:6px 0}main{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:18px 0}figure{margin:0}figcaption{font-weight:650;margin-bottom:10px}img{display:block;width:100%;border-radius:16px;box-shadow:0 1px 6px #2854401c}details{margin:10px 0;background:white;border:1px solid #dce9e3;border-radius:12px;padding:14px}section{padding:16px 0;border-top:1px solid #ddd}summary{cursor:pointer;font-weight:bold;color:#106957}small{color:#50636c}@media(max-width:680px){main{grid-template-columns:1fr}}</style><h1>Tép khám phá</h1><p>Chọn ảnh để xem bản gốc. Mở từng tập để đọc lời kể và chuyển động dự kiến.</p><main>' +
	gallery +
	"</main>" +
	scripts +
	"</html>";
writeFileSync(resolve(dir, "review.html"), html, { flag: "wx" });
