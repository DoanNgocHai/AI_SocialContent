import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { test } from "node:test";
import ts from "typescript";

test("Studio keeps the web shell and persistence adapters outside its modules", () => {
	const root = resolve("apps/web/features/studio");
	const layers = {
		board: ["sequence", "media"],
		sequence: ["flow", "media"],
		flow: ["media"],
		media: [],
	};
	const seen = new Set();
	for (const name of readdirSync(root, { recursive: true })) {
		if (!/\.tsx?$/.test(name)) continue;
		const file = join(root, name);
		const layer = name.split(sep)[0];
		seen.add(layer);
		const imports = ts.preProcessFile(
			readFileSync(file, "utf8"),
			true,
			true,
		).importedFiles;
		for (const { fileName: spec } of imports) {
			assert.ok(
				!spec.startsWith("@ns/database") && !spec.startsWith("@prisma/"),
				name + " → " + spec,
			);
			if (!spec.startsWith(".")) continue;
			const target = resolve(dirname(file), spec);
			if (
				target === resolve("apps/web/lib/api") ||
				target === resolve("apps/web/features/catalog/catalog-model")
			)
				continue;
			const dependency = relative(root, target).split(sep)[0];
			assert.notEqual(dependency, "..", name + " → " + spec);
			if (Object.hasOwn(layers, layer)) {
				assert.ok(
					layer === dependency || layers[layer].includes(dependency),
					name + " → " + spec,
				);
			}
		}
	}
	for (const layer of Object.keys(layers)) assert.ok(seen.has(layer), layer);
});
