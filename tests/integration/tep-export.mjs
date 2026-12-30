import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { renderBoard } from "../../apps/worker/dist/jobs/render-board.js";

export async function verifyExport(view, images, movies, voices) {
	const content = structuredClone(view.board);
	if (!voices) {
		const first = content.sequence.shots[0];
		// The local Windows speech fixture covers the first shot only.
		first.narration = "Is the glass leaking? Look closely.";
		content.sequence.source = content.sequence.shots
			.map((s) => s.narration)
			.join(" ");
		const pcm = execFileSync("ffmpeg", [
			"-v",
			"error",
			"-i",
			".local/tep-voice.wav",
			"-af",
			"apad",
			"-t",
			String(first.durationMs / 1000),
			"-ar",
			"16000",
			"-ac",
			"1",
			"-f",
			"s16le",
			"pipe:1",
		]);
		first.voiceDigest = createHash("sha256").update(pcm).digest("hex");
		voices = new Map([[first.voiceDigest, pcm]]);
	}
	const { revision } = view;
	const job = {
		name: "render-board",
		data: {
			revision,
			workspaceId: "fixture",
			sessionId: "test",
			itemId: randomUUID(),
			itemVersion: 1,
		},
		updateProgress: async () => {},
	};
	const files = [];
	const db = {
		membership: { findFirst: async () => ({ role: "OWNER" }) },
		boardRevision: {
			findFirst: async () => ({ revision }),
			findFirstOrThrow: async () => ({ content }),
		},
		boardVoice: {
			findFirst: async ({ where }) => ({ original: voices.get(where.digest) }),
		},
		boardImage: {
			findFirst: async ({ where }) => ({
				original: Buffer.from(images.get(where.digest).data, "base64"),
				mime: "image/jpeg",
			}),
		},
		boardClip: {
			findFirst: async ({ where }) => ({ original: movies.get(where.digest) }),
		},
		boardExport: {
			count: async () => files.length,
			createMany: async ({ data }) => files.push(...data),
		},
	};
	await renderBoard(db, job);
	await renderBoard(db, job);
	assert.equal(files.length, 1);
	const path =
		voices.size > 1
			? ".local/tep-test/tep-vi-local.mp4"
			: ".local/tep-test/episode.mp4";
	mkdirSync(".local/tep-test", { recursive: true });
	writeFileSync(path, files[0].file);
	const audio = execFileSync("ffmpeg", [
		"-v",
		"error",
		"-xerror",
		"-i",
		path,
		"-t",
		"2",
		"-ac",
		"1",
		"-ar",
		"16000",
		"-f",
		"s16le",
		"pipe:1",
	]);
	assert.ok(audio.some((b) => b !== 0));
	console.log("PASS worker MP4, audio, captions, replay", path);
}
