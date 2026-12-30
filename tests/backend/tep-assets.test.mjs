import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const studio = "apps/web/public/studio/";
const library = read(
	"apps/web/features/studio/sequence/tep-catalog.ts",
).toString();
test("Tép portrait matches the identifier used by Studio", () => {
	const digest = createHash("sha256")
		.update(read(studio + "tep-portrait.jpg"))
		.digest("hex");
	assert.ok(library.includes('"' + digest + '"'));
});
test("Tép demo and shared gestures ship with every poster and clip", () => {
	const rows = JSON.parse(
		read("reference/curious-character/dew/lines.json").toString(),
	);
	assert.equal(rows.length, 10);
	for (const row of rows)
		assert.ok(library.includes(JSON.stringify(row.join(" "))));
	for (let i = 0; i < rows.length + 8; i++) {
		const file = studio + "tep/" + i;
		const poster = read(file + ".jpg");
		assert.equal(poster.readUInt16BE(0), 0xffd8, file);
		assert.equal(poster.readUInt16BE(poster.length - 2), 0xffd9, file);
		const movie = read(file + ".mp4");
		assert.ok(
			library.includes(createHash("sha256").update(movie).digest("hex")),
			file,
		);
		assert.equal(movie.toString("ascii", 4, 8), "ftyp", file);
		assert.ok(movie.length <= 15 * 1024 * 1024, file);
	}
});
